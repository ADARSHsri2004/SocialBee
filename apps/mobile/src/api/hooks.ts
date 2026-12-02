import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PostCategory } from '@socialbee/shared';
import { api } from './api';

export const useFeed = (cat?: PostCategory | 'following') => useQuery({ queryKey: ['feed', cat ?? 'all'], queryFn: () => api.feed(cat) });
export const usePost = (id: string) => useQuery({ queryKey: ['post', id], queryFn: () => api.post(id) });
export const useComments = (id: string) => useQuery({ queryKey: ['comments', id], queryFn: () => api.comments(id) });
export const useEvents = () => useQuery({ queryKey: ['events'], queryFn: api.events });
export const useEvent = (id: string) => useQuery({ queryKey: ['event', id], queryFn: () => api.event(id) });
export const useClubs = () => useQuery({ queryKey: ['clubs'], queryFn: api.clubs });
export const useNotifications = () => useQuery({ queryKey: ['notifications'], queryFn: api.notifications, refetchInterval: 60_000 });
export const useSearch = (q: string) => useQuery({ queryKey: ['search', q], queryFn: () => api.search(q), enabled: q.trim().length > 1 });
export const useRoleRequest = () => useQuery({ queryKey: ['roleRequest'], queryFn: api.myRoleRequest });
export const useOverview = (enabled = true) => useQuery({ queryKey: ['admin'], queryFn: api.admin.overview, enabled });
export const useUserPosts = (id: string) => useQuery({ queryKey: ['userPosts', id], queryFn: () => api.userPosts(id) });
export const useProfile = (id: string) => useQuery({ queryKey: ['profile', id], queryFn: () => api.profile(id) });
export const useAttendees = (id: string) => useQuery({ queryKey: ['attendees', id], queryFn: () => api.attendees(id) });

const refresh = (qc: ReturnType<typeof useQueryClient>, keys: string[]) => () => {
  for (const k of keys) qc.invalidateQueries({ queryKey: [k] });
};

export function useLike() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => api.setLike(id, on),
    onSettled: refresh(qc, ['feed', 'post', 'userPosts', 'search']),
  });
}
export function useRsvp() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, on }: { id: string; on: boolean }) => api.rsvp(id, on), onSettled: refresh(qc, ['events', 'event', 'attendees']) });
}
export function useFollow() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, on }: { id: string; on: boolean }) => api.setFollow(id, on), onSettled: refresh(qc, ['clubs', 'feed']) });
}
export function useFollowUser(id: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (on: boolean) => api.setFollowUser(id, on), onSettled: refresh(qc, ['profile', 'feed']) });
}

// Admin decisions all invalidate the same queue; one helper keeps them identical.
export function useAdminAction<A>(fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSettled: refresh(qc, ['admin', 'feed', 'events', 'notifications']) });
}
