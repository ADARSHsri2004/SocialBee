import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AdminOverview, MyRoleRequest, RoleRequestInput } from '@socialbee/shared';
import { canRequestLeadRole, canSuspend } from '../auth/policies';
import { TokensService } from '../auth/tokens.service';
import { eventInclude, eventView, userRef } from '../common/views';
import type { User } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

const U = { select: { id: true, name: true, department: true, role: true } } as const;

@Injectable()
export class AdminService {
  constructor(
    private db: PrismaService,
    private notifications: NotificationsService,
    private tokens: TokensService,
  ) {}

  private audit(actorId: string, action: string, text: string) {
    return this.db.auditLog.create({ data: { actorId, action, text } });
  }

  // ---- student side: role requests ----
  async myRoleRequest(me: User): Promise<MyRoleRequest> {
    const r = await this.db.roleRequest.findFirst({ where: { userId: me.id, status: 'PENDING' } });
    if (!r) return null;
    const club = await this.db.club.findUniqueOrThrow({ where: { id: r.clubId } });
    return { id: r.id, club: { id: club.id, name: club.name }, status: 'pending' };
  }

  async requestRole(me: User, i: RoleRequestInput) {
    if (!canRequestLeadRole(me)) throw new ForbiddenException('Only students can request the club lead role.');
    if (!(await this.db.club.findUnique({ where: { id: i.clubId } }))) throw new NotFoundException('Club not found.');
    if (await this.db.roleRequest.findFirst({ where: { userId: me.id, status: 'PENDING' } }))
      throw new ConflictException('You already have a request waiting.');
    await this.db.roleRequest.create({ data: { userId: me.id, clubId: i.clubId, note: i.note } });
  }

  // ---- admin side ----
  async overview(): Promise<AdminOverview> {
    const [reqs, events, reports, users, audit] = await Promise.all([
      this.db.roleRequest.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: { user: U } }),
      this.db.event.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: eventInclude('') }),
      this.db.report.findMany({
        where: { status: 'OPEN', post: { hiddenAt: null } },
        orderBy: { createdAt: 'asc' },
        include: { post: { include: { author: U } } },
      }),
      this.db.user.findMany({
        where: { emailVerifiedAt: { not: null }, role: { not: 'ADMIN' } },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, department: true, role: true, suspendedAt: true },
      }),
      this.db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { actor: U } }),
    ]);
    const clubs = new Map((await this.db.club.findMany({ select: { id: true, name: true } })).map((c) => [c.id, c]));
    return {
      roleRequests: reqs.map((r) => ({ id: r.id, user: userRef(r.user), club: clubs.get(r.clubId)!, note: r.note, createdAt: r.createdAt.toISOString() })),
      events: events.map(eventView),
      reports: reports.map((r) => ({
        id: r.id,
        reason: r.reason.toLowerCase() as 'spam',
        createdAt: r.createdAt.toISOString(),
        post: { id: r.post.id, body: r.post.body, author: userRef(r.post.author) },
      })),
      users: users.map((u) => ({ ...userRef(u), suspended: !!u.suspendedAt })),
      audit: audit.map((a) => ({ id: a.id, text: a.text, actor: userRef(a.actor), createdAt: a.createdAt.toISOString() })),
    };
  }

  async decideRole(admin: User, id: string, approve: boolean) {
    const r = await this.db.roleRequest.findUnique({ where: { id }, include: { user: true } });
    if (!r) throw new NotFoundException('Request not found.');
    if (r.status !== 'PENDING') throw new ConflictException('This request was already decided.');
    const club = await this.db.club.findUniqueOrThrow({ where: { id: r.clubId } });
    await this.db.$transaction([
      this.db.roleRequest.update({ where: { id }, data: { status: approve ? 'APPROVED' : 'DECLINED' } }),
      ...(approve
        ? [
            this.db.user.update({ where: { id: r.userId }, data: { role: 'CLUB_LEAD' } }),
            this.db.clubLead.createMany({ data: [{ clubId: r.clubId, userId: r.userId }], skipDuplicates: true }),
          ]
        : []),
      this.db.auditLog.create({
        data: { actorId: admin.id, action: 'role_request', text: `${approve ? 'Approved' : 'Declined'} ${r.user.name} as lead of ${club.name}` },
      }),
    ]);
    await this.notifications.notify(
      r.userId,
      'ROLE_APPROVED',
      approve ? `You’re now a lead of ${club.name}. You can create events.` : `Your request to lead ${club.name} was declined.`,
      '/(tabs)/me',
    );
  }

  async decideEvent(admin: User, id: string, approve: boolean) {
    const e = await this.db.event.findUnique({ where: { id } });
    if (!e) throw new NotFoundException('Event not found.');
    if (e.status !== 'PENDING') throw new ConflictException('This event was already decided.');
    await this.db.$transaction([
      this.db.event.update({ where: { id }, data: { status: approve ? 'APPROVED' : 'REJECTED' } }),
      this.db.auditLog.create({ data: { actorId: admin.id, action: 'event', text: `${approve ? 'Approved' : 'Rejected'} event “${e.title}”` } }),
    ]);
    await this.notifications.notify(
      e.createdById,
      'NOTICE',
      approve ? `“${e.title}” was approved and is now visible to students.` : `“${e.title}” wasn’t approved.`,
      `/event/${id}`,
    );
  }

  async decideReport(admin: User, id: string, hide: boolean) {
    const r = await this.db.report.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Report not found.');
    if (r.status !== 'OPEN') throw new ConflictException('This report was already handled.');
    await this.db.$transaction(async (tx) => {
      // Hiding resolves every open report on the same post, so the queue doesn't keep showing a post that's gone.
      if (hide) {
        await tx.post.update({ where: { id: r.postId }, data: { hiddenAt: new Date() } });
        await tx.report.updateMany({ where: { postId: r.postId, status: 'OPEN' }, data: { status: 'HIDDEN' } });
      } else await tx.report.update({ where: { id }, data: { status: 'DISMISSED' } });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: 'report', text: `${hide ? 'Hid a post' : 'Dismissed a report'} (${r.reason.toLowerCase()})` },
      });
    });
  }

  async setSuspended(admin: User, targetId: string, on: boolean) {
    const t = await this.db.user.findUnique({ where: { id: targetId } });
    if (!t) throw new NotFoundException('Person not found.');
    if (!canSuspend(admin, t)) throw new BadRequestException('You can’t suspend this account.');
    await this.db.user.update({ where: { id: t.id }, data: { suspendedAt: on ? new Date() : null } });
    if (on) await this.tokens.revokeAllFor(t.id);
    await this.audit(admin.id, 'suspension', `${on ? 'Suspended' : 'Reinstated'} ${t.name}`);
  }
}
