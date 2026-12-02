import { Injectable, NotFoundException } from '@nestjs/common';
import type { ClubView } from '@socialbee/shared';
import { userRef } from '../common/views';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ClubsService {
  constructor(private db: PrismaService) {}

  private view(c: { id: string; name: string; tagline: string; about: string; _count: { followers: number }; followers: unknown[] }): ClubView {
    return { id: c.id, name: c.name, tagline: c.tagline, about: c.about, followers: c._count.followers, following: c.followers.length > 0 };
  }
  private include = (userId: string) => ({ _count: { select: { followers: true } }, followers: { where: { userId }, select: { userId: true } } }) as const;

  async list(me: User) {
    return (await this.db.club.findMany({ orderBy: { name: 'asc' }, include: this.include(me.id) })).map((c) => this.view(c));
  }
  async get(me: User, id: string) {
    const c = await this.db.club.findUnique({ where: { id }, include: this.include(me.id) });
    if (!c) throw new NotFoundException('Club not found.');
    return this.view(c);
  }
  async setFollow(me: User, clubId: string, on: boolean) {
    if (!(await this.db.club.findUnique({ where: { id: clubId }, select: { id: true } }))) throw new NotFoundException('Club not found.');
    if (on) await this.db.clubFollow.createMany({ data: [{ clubId, userId: me.id }], skipDuplicates: true });
    else await this.db.clubFollow.deleteMany({ where: { clubId, userId: me.id } });
    return { following: on };
  }

  async profile(me: User, id: string) {
    const u = await this.db.user.findFirst({
      where: { id, emailVerifiedAt: { not: null }, suspendedAt: null },
      include: { followers: { where: { followerId: me.id }, select: { followerId: true } } },
    });
    if (!u) throw new NotFoundException('Person not found.');
    return { ...userRef(u), year: u.year, following: u.followers.length > 0 };
  }
  async setFollowUser(me: User, id: string, on: boolean) {
    if (id === me.id) throw new NotFoundException('You can’t follow yourself.');
    if (!(await this.db.user.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException('Person not found.');
    if (on) await this.db.userFollow.createMany({ data: [{ followerId: me.id, followedId: id }], skipDuplicates: true });
    else await this.db.userFollow.deleteMany({ where: { followerId: me.id, followedId: id } });
    return { following: on };
  }
}
