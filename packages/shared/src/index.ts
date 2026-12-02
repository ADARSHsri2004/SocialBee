import { z } from 'zod';

export const Role = z.enum(['student', 'club_lead', 'admin']);
export type Role = z.infer<typeof Role>;

export const PostCategory = z.enum(['general', 'academic', 'clubs', 'placements', 'lost_found']);
export type PostCategory = z.infer<typeof PostCategory>;

export const User = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  department: z.string(),
  year: z.number().int().min(1).max(6),
  role: Role,
});
export type User = z.infer<typeof User>;

export const Club = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  about: z.string(),
  followers: z.number().int(),
});
export type Club = z.infer<typeof Club>;

export const Post = z.object({
  id: z.string(),
  authorId: z.string(),
  clubId: z.string().nullable(),
  official: z.boolean(),
  category: PostCategory,
  body: z.string().min(1).max(1000),
  image: z.string().nullable(),
  likes: z.number().int(),
  comments: z.number().int(),
  createdAt: z.string(),
});
export type Post = z.infer<typeof Post>;

export const Comment = z.object({
  id: z.string(),
  postId: z.string(),
  authorId: z.string(),
  body: z.string().min(1).max(500),
  createdAt: z.string(),
});
export type Comment = z.infer<typeof Comment>;

export const CampusEvent = z.object({
  id: z.string(),
  clubId: z.string(),
  title: z.string(),
  description: z.string(),
  venue: z.string(),
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.number().int(),
  going: z.number().int(),
  tone: z.number().int(),
  status: z.enum(['pending', 'approved']),
  createdBy: z.string(),
});
export type CampusEvent = z.infer<typeof CampusEvent>;

export const Notification = z.object({
  id: z.string(),
  kind: z.enum(['like', 'comment', 'event_reminder', 'role_approved', 'notice']),
  text: z.string(),
  targetPath: z.string(),
  createdAt: z.string(),
  read: z.boolean(),
});
export type Notification = z.infer<typeof Notification>;

export const SignupInput = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters'),
});
export type SignupInput = z.infer<typeof SignupInput>;

export const ReportReason = z.enum(['spam', 'harassment', 'misinformation', 'other']);
export type ReportReason = z.infer<typeof ReportReason>;

export const Report = z.object({
  id: z.string(),
  postId: z.string(),
  reporterId: z.string(),
  reason: ReportReason,
  status: z.enum(['open', 'hidden', 'dismissed']),
  createdAt: z.string(),
});
export type Report = z.infer<typeof Report>;

export const RoleRequest = z.object({
  id: z.string(),
  userId: z.string(),
  clubId: z.string(),
  note: z.string().max(300),
  status: z.enum(['pending', 'approved', 'declined']),
  createdAt: z.string(),
});
export type RoleRequest = z.infer<typeof RoleRequest>;

export const AuditEntry = z.object({
  id: z.string(),
  actorId: z.string(),
  text: z.string(),
  createdAt: z.string(),
});
export type AuditEntry = z.infer<typeof AuditEntry>;

export const EventInput = z.object({
  title: z.string().min(3, 'Give the event a title'),
  venue: z.string().min(2, 'Add a venue'),
  description: z.string().min(10, 'Describe it in a sentence or two'),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(2000),
  startsAt: z.string(),
  endsAt: z.string(),
});
export type EventInput = z.infer<typeof EventInput>;

export const VerifyOtpInput = z.object({ email: z.string().email(), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });
export type VerifyOtpInput = z.infer<typeof VerifyOtpInput>;
export const LoginInput = z.object({ email: z.string().email(), password: z.string().min(1) });
export type LoginInput = z.infer<typeof LoginInput>;
export const RefreshInput = z.object({ refreshToken: z.string().min(20) });
export type RefreshInput = z.infer<typeof RefreshInput>;
export const ProfileInput = z.object({ department: z.string().min(2).max(60), year: z.number().int().min(1).max(6) });
export type ProfileInput = z.infer<typeof ProfileInput>;
export type AuthTokens = { accessToken: string; refreshToken: string };

export const CreatePostInput = z.object({
  body: z.string().trim().min(1).max(1000),
  category: PostCategory.default('general'),
  imageKey: z.string().max(200).nullable().optional(),
  official: z.boolean().optional(),
  asClub: z.boolean().optional(),
});
export type CreatePostInput = z.infer<typeof CreatePostInput>;
export const CommentInput = z.object({ body: z.string().trim().min(1).max(500) });
export type CommentInput = z.infer<typeof CommentInput>;
export const ReportInput = z.object({ reason: ReportReason });
export type ReportInput = z.infer<typeof ReportInput>;
export const RoleRequestInput = z.object({ clubId: z.string(), note: z.string().trim().min(5).max(300) });
export type RoleRequestInput = z.infer<typeof RoleRequestInput>;
export const DecisionInput = z.object({ approve: z.boolean() });
export type DecisionInput = z.infer<typeof DecisionInput>;
export const PresignInput = z.object({ contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']) });
export type PresignInput = z.infer<typeof PresignInput>;

// Response shapes shared by the API and the app.
export type UserRef = { id: string; name: string; department: string; role: Role };
export type ClubRef = { id: string; name: string };
export type MeView = User & { ledClubs: ClubRef[] };
export type PostView = {
  id: string;
  author: UserRef;
  club: ClubRef | null;
  official: boolean;
  category: PostCategory;
  body: string;
  image: string | null;
  likes: number;
  comments: number;
  liked: boolean;
  createdAt: string;
};
export type CommentView = { id: string; postId: string; author: UserRef; body: string; createdAt: string };
export type EventView = {
  id: string;
  club: ClubRef;
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  going: number;
  isGoing: boolean;
  status: 'pending' | 'approved' | 'rejected';
  tone: number;
};
export type ClubView = Club & { following: boolean };
export type NotificationView = Notification;
export type MyRoleRequest = { id: string; club: ClubRef; status: 'pending' | 'approved' | 'declined' } | null;
export type AdminOverview = {
  roleRequests: { id: string; user: UserRef; club: ClubRef; note: string; createdAt: string }[];
  events: EventView[];
  reports: { id: string; reason: ReportReason; createdAt: string; post: { id: string; body: string; author: UserRef } }[];
  users: (UserRef & { suspended: boolean })[];
  audit: { id: string; text: string; actor: UserRef; createdAt: string }[];
};
export type SearchResult = { posts: PostView[]; events: EventView[]; clubs: ClubView[] };
