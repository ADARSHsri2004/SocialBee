import type { ClubRef, EventView, PostView, UserRef } from '@socialbee/shared';
import type { Club, Event, Post, User } from '../generated/prisma/client';

export const userRef = (u: Pick<User, 'id' | 'name' | 'department' | 'role'>): UserRef => ({
  id: u.id,
  name: u.name,
  department: u.department,
  role: u.role.toLowerCase() as UserRef['role'],
});
export const clubRef = (c: Pick<Club, 'id' | 'name'>): ClubRef => ({ id: c.id, name: c.name });
const tone = (id: string) => [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 6;

export const postInclude = (userId: string) =>
  ({
    author: { select: { id: true, name: true, department: true, role: true } },
    club: { select: { id: true, name: true } },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { userId }, select: { userId: true } },
  }) as const;

type PostRow = Post & {
  author: Pick<User, 'id' | 'name' | 'department' | 'role'>;
  club: Pick<Club, 'id' | 'name'> | null;
  _count: { likes: number; comments: number };
  likes: unknown[];
};
export const postView = (p: PostRow, image: string | null): PostView => ({
  id: p.id,
  author: userRef(p.author),
  club: p.club ? clubRef(p.club) : null,
  official: p.official,
  category: p.category.toLowerCase() as PostView['category'],
  body: p.body,
  image,
  likes: p._count.likes,
  comments: p._count.comments,
  liked: p.likes.length > 0,
  createdAt: p.createdAt.toISOString(),
});

export const eventInclude = (userId: string) =>
  ({ club: { select: { id: true, name: true } }, _count: { select: { rsvps: true } }, rsvps: { where: { userId }, select: { userId: true } } }) as const;
type EventRow = Event & { club: Pick<Club, 'id' | 'name'>; _count: { rsvps: number }; rsvps: unknown[] };
export const eventView = (e: EventRow): EventView => ({
  id: e.id,
  club: clubRef(e.club),
  title: e.title,
  description: e.description,
  venue: e.venue,
  startsAt: e.startsAt.toISOString(),
  endsAt: e.endsAt.toISOString(),
  capacity: e.capacity,
  going: e._count.rsvps,
  isGoing: e.rsvps.length > 0,
  status: e.status.toLowerCase() as EventView['status'],
  tone: tone(e.id),
});
