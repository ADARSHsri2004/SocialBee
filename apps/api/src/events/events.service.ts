import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { EventInput } from '@socialbee/shared';
import { canCreateEventFor, canViewEvent } from '../auth/policies';
import { eventInclude, eventView, userRef } from '../common/views';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EventsService {
  constructor(private db: PrismaService) {}

  /** Upcoming approved events, plus the caller's own pending ones so a lead sees what they submitted. */
  async list(me: User) {
    const rows = await this.db.event.findMany({
      where: { endsAt: { gte: new Date() }, OR: [{ status: 'APPROVED' }, { createdById: me.id, status: 'PENDING' }] },
      orderBy: { startsAt: 'asc' },
      include: eventInclude(me.id),
    });
    return rows.map(eventView);
  }

  async get(me: User, id: string) {
    const e = await this.db.event.findUnique({ where: { id }, include: eventInclude(me.id) });
    if (!e || !canViewEvent(me, e)) throw new NotFoundException('Event not found.');
    return eventView(e);
  }

  async create(me: User, i: EventInput & { clubId?: string }) {
    const led = (await this.db.clubLead.findMany({ where: { userId: me.id }, select: { clubId: true } })).map((l) => l.clubId);
    const clubId = i.clubId ?? led[0];
    if (!clubId || !canCreateEventFor(me, led, clubId)) throw new ForbiddenException('Only club leads can create events for their club.');
    const starts = new Date(i.startsAt),
      ends = new Date(i.endsAt);
    if (ends <= starts) throw new BadRequestException('The event must end after it starts.');
    if (starts < new Date()) throw new BadRequestException('The event must start in the future.');
    const e = await this.db.event.create({
      data: { clubId, createdById: me.id, title: i.title, description: i.description, venue: i.venue, capacity: i.capacity, startsAt: starts, endsAt: ends },
      include: eventInclude(me.id),
    });
    return eventView(e);
  }

  /**
   * Capacity is enforced inside a transaction that locks the event row, so two people
   * racing for the last seat can't both get it.
   */
  async setRsvp(me: User, id: string, on: boolean) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;
      const e = await tx.event.findUnique({ where: { id }, include: { _count: { select: { rsvps: true } } } });
      if (!e || e.status !== 'APPROVED') throw new NotFoundException('Event not found.');
      const existing = await tx.rsvp.findUnique({ where: { eventId_userId: { eventId: id, userId: me.id } } });
      if (!on) {
        if (existing) await tx.rsvp.delete({ where: { eventId_userId: { eventId: id, userId: me.id } } });
        return { isGoing: false, going: e._count.rsvps - (existing ? 1 : 0) };
      }
      if (e.endsAt < new Date()) throw new ConflictException('This event has already ended.');
      if (existing) return { isGoing: true, going: e._count.rsvps };
      if (e._count.rsvps >= e.capacity) throw new ConflictException('This event is full.');
      await tx.rsvp.create({ data: { eventId: id, userId: me.id } });
      return { isGoing: true, going: e._count.rsvps + 1 };
    });
  }

  async attendees(me: User, id: string) {
    await this.get(me, id);
    const [total, rows] = await Promise.all([
      this.db.rsvp.count({ where: { eventId: id } }),
      this.db.rsvp.findMany({
        where: { eventId: id },
        orderBy: { createdAt: 'asc' },
        take: 50,
        include: { user: { select: { id: true, name: true, department: true, role: true } } },
      }),
    ]);
    return { total, people: rows.map((r) => userRef(r.user)) };
  }
}
