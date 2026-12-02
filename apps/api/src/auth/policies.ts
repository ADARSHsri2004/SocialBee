import type { Event, Role } from '../generated/prisma/client';

type Actor = { id: string; role: Role };

// Authorization rules live here as pure functions so they can be tested without HTTP or a database.
export const canPostOfficial = (u: Actor) => u.role === 'ADMIN';
export const canPostAsClub = (u: Actor, ledClubIds: string[]) => u.role === 'CLUB_LEAD' && ledClubIds.length > 0;
export const canCreateEventFor = (u: Actor, ledClubIds: string[], clubId: string) => u.role === 'CLUB_LEAD' && ledClubIds.includes(clubId);
export const canViewEvent = (u: Actor, e: Pick<Event, 'status' | 'createdById'>) => e.status === 'APPROVED' || e.createdById === u.id || u.role === 'ADMIN';
export const canRequestLeadRole = (u: Actor) => u.role === 'STUDENT';
export const canSuspend = (actor: Actor, target: Actor) => actor.role === 'ADMIN' && actor.id !== target.id && target.role !== 'ADMIN';
