import { Controller, Get, Query } from '@nestjs/common';
import type { SearchResult } from '@socialbee/shared';
import { CurrentUser } from '../auth/auth.guard';
import { eventInclude, eventView } from '../common/views';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PostsService, visiblePosts } from '../posts/posts.service';
import { postInclude } from '../common/views';

// Keyword search (ILIKE). Full-text search is deferred to phase 2, per the plan.
@Controller('search')
export class SearchController {
  constructor(
    private db: PrismaService,
    private posts: PostsService,
  ) {}
  @Get()
  async search(@CurrentUser() me: User, @Query('q') q = ''): Promise<SearchResult> {
    const s = q.trim().slice(0, 80);
    if (s.length < 2) return { posts: [], events: [], clubs: [] };
    const has = { contains: s, mode: 'insensitive' as const };
    const [posts, events, clubs] = await Promise.all([
      this.db.post.findMany({ where: { body: has, ...visiblePosts }, orderBy: { createdAt: 'desc' }, take: 20, include: postInclude(me.id) }),
      this.db.event.findMany({
        where: { status: 'APPROVED', endsAt: { gte: new Date() }, OR: [{ title: has }, { description: has }] },
        orderBy: { startsAt: 'asc' },
        take: 20,
        include: eventInclude(me.id),
      }),
      this.db.club.findMany({
        where: { OR: [{ name: has }, { tagline: has }] },
        take: 20,
        include: { _count: { select: { followers: true } }, followers: { where: { userId: me.id }, select: { userId: true } } },
      }),
    ]);
    return {
      posts: await this.posts.views(posts),
      events: events.map(eventView),
      clubs: clubs.map((c) => ({
        id: c.id,
        name: c.name,
        tagline: c.tagline,
        about: c.about,
        followers: c._count.followers,
        following: c.followers.length > 0,
      })),
    };
  }
}
