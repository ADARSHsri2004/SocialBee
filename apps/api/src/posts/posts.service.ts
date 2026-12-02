import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CommentInput, CreatePostInput, PostView, ReportInput } from '@socialbee/shared';
import { canPostAsClub, canPostOfficial } from '../auth/policies';
import { postInclude, postView, userRef } from '../common/views';
import type { Prisma, User } from '../generated/prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

const CATEGORIES = ['general', 'academic', 'clubs', 'placements', 'lost_found'];
export const visiblePosts: Prisma.PostWhereInput = { hiddenAt: null, author: { suspendedAt: null } };

@Injectable()
export class PostsService {
  constructor(
    private db: PrismaService,
    private storage: StorageService,
    private notifications: NotificationsService,
  ) {}

  async views(rows: Parameters<typeof postView>[0][]): Promise<PostView[]> {
    return Promise.all(rows.map(async (p) => postView(p, await this.storage.signedGet(p.imageKey))));
  }

  async feed(me: User, filter?: string, take = 50) {
    const where: Prisma.PostWhereInput = { ...visiblePosts };
    if (filter === 'following') {
      const [clubs, people] = await Promise.all([
        this.db.clubFollow.findMany({ where: { userId: me.id }, select: { clubId: true } }),
        this.db.userFollow.findMany({ where: { followerId: me.id }, select: { followedId: true } }),
      ]);
      where.OR = [
        { official: true },
        { authorId: me.id },
        { authorId: { in: people.map((p) => p.followedId) } },
        { clubId: { in: clubs.map((c) => c.clubId) } },
      ];
    } else if (filter && CATEGORIES.includes(filter)) where.category = filter.toUpperCase() as Prisma.PostWhereInput['category'];
    const rows = await this.db.post.findMany({ where, orderBy: { createdAt: 'desc' }, take, include: postInclude(me.id) });
    return this.views(rows);
  }

  async get(me: User, id: string) {
    const row = await this.db.post.findFirst({ where: { id, ...visiblePosts }, include: postInclude(me.id) });
    if (!row) throw new NotFoundException('This post isn’t available.');
    return (await this.views([row]))[0];
  }

  async byAuthor(me: User, authorId: string) {
    const rows = await this.db.post.findMany({
      where: { authorId, clubId: null, ...visiblePosts },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: postInclude(me.id),
    });
    return this.views(rows);
  }

  async create(me: User, i: CreatePostInput) {
    if (i.official && !canPostOfficial(me)) throw new ForbiddenException('Only admins can post official notices.');
    let clubId: string | null = null;
    if (i.asClub) {
      const led = await this.db.clubLead.findMany({ where: { userId: me.id }, select: { clubId: true } });
      if (
        !canPostAsClub(
          me,
          led.map((l) => l.clubId),
        )
      )
        throw new ForbiddenException('Only club leads can post as a club.');
      clubId = led[0].clubId;
    }
    if (i.imageKey && !i.imageKey.startsWith(`posts/${me.id}/`)) throw new BadRequestException('That image wasn’t uploaded by you.');
    const post = await this.db.post.create({
      data: {
        authorId: me.id,
        clubId,
        official: !!i.official,
        category: (i.official ? 'ACADEMIC' : i.category.toUpperCase()) as 'GENERAL',
        body: i.body,
        imageKey: i.imageKey ?? null,
      },
      include: postInclude(me.id),
    });
    if (post.official) {
      const everyone = await this.db.user.findMany({ where: { emailVerifiedAt: { not: null }, suspendedAt: null, id: { not: me.id } }, select: { id: true } });
      await this.notifications.notify(
        everyone.map((u) => u.id),
        'NOTICE',
        `${me.name} posted an official notice.`,
        `/post/${post.id}`,
      );
    }
    return (await this.views([post]))[0];
  }

  async setLike(me: User, postId: string, like: boolean) {
    const post = await this.db.post.findFirst({ where: { id: postId, ...visiblePosts }, select: { id: true, authorId: true } });
    if (!post) throw new NotFoundException('This post isn’t available.');
    if (like) {
      const { count } = await this.db.like.createMany({ data: [{ postId, userId: me.id }], skipDuplicates: true });
      if (count && post.authorId !== me.id) await this.notifications.notify(post.authorId, 'LIKE', `${me.name} liked your post.`, `/post/${postId}`);
    } else await this.db.like.deleteMany({ where: { postId, userId: me.id } });
    return { liked: like, likes: await this.db.like.count({ where: { postId } }) };
  }

  async comments(postId: string) {
    const rows = await this.db.comment.findMany({
      where: { postId, post: visiblePosts },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: { author: { select: { id: true, name: true, department: true, role: true } } },
    });
    return rows.map((c) => ({ id: c.id, postId: c.postId, author: userRef(c.author), body: c.body, createdAt: c.createdAt.toISOString() }));
  }

  async addComment(me: User, postId: string, i: CommentInput) {
    const post = await this.db.post.findFirst({ where: { id: postId, ...visiblePosts }, select: { authorId: true } });
    if (!post) throw new NotFoundException('This post isn’t available.');
    const c = await this.db.comment.create({
      data: { postId, authorId: me.id, body: i.body },
      include: { author: { select: { id: true, name: true, department: true, role: true } } },
    });
    if (post.authorId !== me.id) await this.notifications.notify(post.authorId, 'COMMENT', `${me.name} commented on your post.`, `/post/${postId}`);
    return { id: c.id, postId, author: userRef(c.author), body: c.body, createdAt: c.createdAt.toISOString() };
  }

  /** Idempotent per reporter: reporting twice doesn't double the admin's queue. */
  async report(me: User, postId: string, i: ReportInput) {
    const post = await this.db.post.findFirst({ where: { id: postId, ...visiblePosts }, select: { authorId: true } });
    if (!post) throw new NotFoundException('This post isn’t available.');
    if (post.authorId === me.id) throw new ConflictException('You can’t report your own post.');
    await this.db.report.createMany({ data: [{ postId, reporterId: me.id, reason: i.reason.toUpperCase() as 'SPAM' }], skipDuplicates: true });
  }
}
