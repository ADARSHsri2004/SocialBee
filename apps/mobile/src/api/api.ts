import type {
  AdminOverview,
  AuthTokens,
  ClubView,
  CommentView,
  EventInput,
  EventView,
  MeView,
  MyRoleRequest,
  NotificationView,
  PostCategory,
  PostView,
  ReportReason,
  SearchResult,
  SignupInput,
  UserRef,
} from '@socialbee/shared';
import { ApiError, http, saveTokens } from './http';

const get = <T>(p: string) => http<T>('GET', p);
const post = <T = void>(p: string, b?: unknown) => http<T>('POST', p, b ?? {});
const put = <T = void>(p: string) => http<T>('PUT', p);
const del = <T = void>(p: string) => http<T>('DELETE', p);

export type Feed = PostView[];
export type Profile = UserRef & { year: number; following: boolean };
export type Attendees = { total: number; people: UserRef[] };

export const api = {
  // auth
  signup: (i: SignupInput) => http<{ ok: true }>('POST', '/auth/signup', i, { auth: false }),
  async verifyOtp(email: string, code: string) {
    await saveTokens(await http<AuthTokens>('POST', '/auth/verify-otp', { email, code }, { auth: false }));
  },
  async login(email: string, password: string) {
    await saveTokens(await http<AuthTokens>('POST', '/auth/login', { email, password }, { auth: false }));
  },
  me: () => get<MeView>('/me'),

  // feed + posts
  feed: (filter?: PostCategory | 'following') => get<Feed>(`/feed${filter ? `?filter=${filter}` : ''}`),
  post: (id: string) =>
    get<PostView>(`/posts/${id}`).catch((e) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
  comments: (id: string) => get<CommentView[]>(`/posts/${id}/comments`),
  addComment: (id: string, body: string) => post<CommentView>(`/posts/${id}/comments`, { body }),
  setLike: (id: string, on: boolean) => (on ? put(`/posts/${id}/like`) : del(`/posts/${id}/like`)),
  createPost: (b: { body: string; category: PostCategory; imageKey?: string | null; official?: boolean; asClub?: boolean }) => post<PostView>('/posts', b),
  report: (id: string, reason: ReportReason) => post(`/posts/${id}/report`, { reason }),
  userPosts: (id: string) => get<Feed>(`/users/${id}/posts`),

  // people + clubs
  profile: (id: string) => get<Profile>(`/users/${id}`),
  setFollowUser: (id: string, on: boolean) => (on ? put(`/users/${id}/follow`) : del(`/users/${id}/follow`)),
  clubs: () => get<ClubView[]>('/clubs'),
  setFollow: (id: string, on: boolean) => (on ? put(`/clubs/${id}/follow`) : del(`/clubs/${id}/follow`)),

  // events
  events: () => get<EventView[]>('/events'),
  event: (id: string) => get<EventView>(`/events/${id}`),
  rsvp: (id: string, on: boolean) =>
    on ? put<{ isGoing: boolean; going: number }>(`/events/${id}/rsvp`) : del<{ isGoing: boolean; going: number }>(`/events/${id}/rsvp`),
  attendees: (id: string) => get<Attendees>(`/events/${id}/attendees`),
  createEvent: (i: EventInput) => post<EventView>('/events', i),

  // misc
  notifications: () => get<NotificationView[]>('/notifications'),
  markRead: () => post('/notifications/read'),
  search: (q: string) => get<SearchResult>(`/search?q=${encodeURIComponent(q.trim())}`),
  myRoleRequest: () => get<MyRoleRequest>('/role-requests/mine'),
  requestRole: (clubId: string, note: string) => post('/role-requests', { clubId, note }),

  /** Picks the right extension, asks the API for a presigned URL, uploads straight to storage, returns the object key. */
  async uploadImage(uri: string, mimeType?: string | null) {
    const contentType = mimeType === 'image/png' || mimeType === 'image/webp' ? mimeType : 'image/jpeg';
    const { key, uploadUrl } = await post<{ key: string; uploadUrl: string }>('/uploads/presign', { contentType });
    const blob = await (await fetch(uri)).blob();
    const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': contentType }, body: blob });
    if (!res.ok) throw new ApiError(res.status, 'Couldn’t upload the photo. Try again.');
    return key;
  },

  admin: {
    overview: () => get<AdminOverview>('/admin/overview'),
    decideRole: (id: string, approve: boolean) => post(`/admin/role-requests/${id}/decision`, { approve }),
    decideEvent: (id: string, approve: boolean) => post(`/admin/events/${id}/decision`, { approve }),
    decideReport: (id: string, hide: boolean) => post(`/admin/reports/${id}/decision`, { approve: hide }),
    setSuspended: (id: string, on: boolean) => (on ? put(`/admin/users/${id}/suspension`) : del(`/admin/users/${id}/suspension`)),
  },
};
