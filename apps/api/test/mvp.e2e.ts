import { canCreateEventFor, canPostAsClub, canPostOfficial, canRequestLeadRole, canSuspend, canViewEvent } from '../src/auth/policies';
import { startApp, type Harness } from './harness';

let h: Harness;
beforeAll(async () => {
  h = await startApp();
});
afterAll(() => h?.stop());

const soon = (days = 2, hours = 2) => {
  const s = new Date(Date.now() + days * 864e5);
  return { startsAt: s.toISOString(), endsAt: new Date(+s + hours * 36e5).toISOString() };
};
const eventBody = (o: object = {}) => ({ title: 'Test event', venue: 'Hall A', description: 'A test event for the suite.', capacity: 5, ...soon(), ...o });
async function club(name: string, leadEmail?: string) {
  const c = await h.db.club.create({ data: { name, tagline: 't', about: 'a' } });
  if (leadEmail) await h.db.clubLead.create({ data: { clubId: c.id, userId: await h.idOf(leadEmail) } });
  return c;
}
/** An approved event owned by a lead, ready for RSVPs. */
async function approvedEvent(leadEmail: string, clubId: string, capacity: number) {
  return h.db.event.create({
    data: {
      clubId,
      createdById: await h.idOf(leadEmail),
      title: `Event ${capacity}`,
      description: 'd',
      venue: 'v',
      capacity,
      status: 'APPROVED',
      startsAt: new Date(soon().startsAt),
      endsAt: new Date(soon().endsAt),
    },
  });
}

describe('authorization policies', () => {
  const student = { id: 's', role: 'STUDENT' as const },
    lead = { id: 'l', role: 'CLUB_LEAD' as const },
    admin = { id: 'a', role: 'ADMIN' as const };
  it('only admins post official notices; only leads post as a club', () => {
    expect([student, lead, admin].map(canPostOfficial)).toEqual([false, false, true]);
    expect(canPostAsClub(lead, ['c1'])).toBe(true);
    expect(canPostAsClub(lead, [])).toBe(false);
    expect(canPostAsClub(student, ['c1'])).toBe(false);
  });
  it('leads create events only for clubs they lead', () => {
    expect(canCreateEventFor(lead, ['c1'], 'c1')).toBe(true);
    expect(canCreateEventFor(lead, ['c1'], 'c2')).toBe(false);
    expect(canCreateEventFor(student, ['c1'], 'c1')).toBe(false);
  });
  it('unapproved events are visible only to their creator and admins', () => {
    const pending = { status: 'PENDING' as const, createdById: 'l' };
    expect([student, lead, admin].map((u) => canViewEvent(u, pending))).toEqual([false, true, true]);
    expect(canViewEvent(student, { status: 'APPROVED', createdById: 'l' })).toBe(true);
  });
  it('admins can suspend others but not themselves or other admins; only students request lead', () => {
    expect(canSuspend(admin, student)).toBe(true);
    expect(canSuspend(admin, admin)).toBe(false);
    expect(canSuspend(admin, { id: 'a2', role: 'ADMIN' })).toBe(false);
    expect(canSuspend(lead, student)).toBe(false);
    expect([student, lead].map(canRequestLeadRole)).toEqual([true, false]);
  });
});

describe('role gating over HTTP', () => {
  it('rejects anonymous and non-admin access to admin routes', async () => {
    const student = await h.signUp('g.student@college.edu');
    const admin = await h.signUp('g.admin@college.edu', 'ADMIN');
    await h.api().get('/v1/admin/overview').expect(401);
    await h.as(student).get('/v1/admin/overview').expect(403);
    await h.as(admin).get('/v1/admin/overview').expect(200);
  });
});

describe('RSVP capacity', () => {
  it('lets exactly one of two simultaneous requests take the last seat', async () => {
    const lead = 'r.lead@college.edu';
    await h.signUp(lead, 'CLUB_LEAD');
    const c = await club('Race Club', lead);
    const e = await approvedEvent(lead, c.id, 1);
    const [a, b] = await Promise.all([h.signUp('r.a@college.edu'), h.signUp('r.b@college.edu')]);
    const results = await Promise.all([h.as(a).put(`/v1/events/${e.id}/rsvp`), h.as(b).put(`/v1/events/${e.id}/rsvp`)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await h.db.rsvp.count({ where: { eventId: e.id } })).toBe(1);
  });

  it('frees the seat on cancel, is idempotent, and refuses unapproved events', async () => {
    const lead = 'r2.lead@college.edu';
    await h.signUp(lead, 'CLUB_LEAD');
    const c = await club('Seats Club', lead);
    const e = await approvedEvent(lead, c.id, 1);
    const [a, b] = await Promise.all([h.signUp('r2.a@college.edu'), h.signUp('r2.b@college.edu')]);
    await h.as(a).put(`/v1/events/${e.id}/rsvp`).expect(200);
    await h.as(a).put(`/v1/events/${e.id}/rsvp`).expect(200); // idempotent
    expect((await h.as(b).put(`/v1/events/${e.id}/rsvp`).expect(409)).body.message).toMatch(/full/i);
    await h.as(a).del(`/v1/events/${e.id}/rsvp`).expect(200);
    await h.as(b).put(`/v1/events/${e.id}/rsvp`).expect(200);
    const pending = await h.db.event.update({ where: { id: e.id }, data: { status: 'PENDING' } });
    await h.as(a).put(`/v1/events/${pending.id}/rsvp`).expect(404);
  });
});

describe('events: creation and approval', () => {
  it('students cannot create events; leads create pending ones that only they see until an admin approves', async () => {
    const lead = 'e.lead@college.edu';
    const [student, leadT, admin] = await Promise.all([
      h.signUp('e.student@college.edu'),
      h.signUp(lead, 'CLUB_LEAD'),
      h.signUp('e.admin@college.edu', 'ADMIN'),
    ]);
    await club('Events Club', lead);
    await h.as(student).post('/v1/events', eventBody()).expect(403);
    await h
      .as(leadT)
      .post('/v1/events', eventBody({ title: 'Past', startsAt: new Date(Date.now() - 36e5).toISOString(), endsAt: new Date().toISOString() }))
      .expect(400);
    await h
      .as(leadT)
      .post('/v1/events', eventBody({ capacity: 0 }))
      .expect(400);
    const created = (
      await h
        .as(leadT)
        .post('/v1/events', eventBody({ title: 'Needs approval' }))
        .expect(201)
    ).body;
    expect(created.status).toBe('pending');

    expect((await h.as(student).get('/v1/events')).body.map((e: { id: string }) => e.id)).not.toContain(created.id);
    await h.as(student).get(`/v1/events/${created.id}`).expect(404);
    expect((await h.as(leadT).get('/v1/events')).body.map((e: { id: string }) => e.id)).toContain(created.id);

    expect((await h.as(admin).get('/v1/admin/overview')).body.events.map((e: { id: string }) => e.id)).toContain(created.id);
    await h.as(admin).post(`/v1/admin/events/${created.id}/decision`, { approve: true }).expect(204);
    await h.as(admin).post(`/v1/admin/events/${created.id}/decision`, { approve: true }).expect(409); // already decided
    expect((await h.as(student).get('/v1/events')).body.map((e: { id: string }) => e.id)).toContain(created.id);
    expect((await h.as(leadT).get('/v1/notifications')).body.some((n: { text: string }) => /approved/.test(n.text))).toBe(true);
  });
});

describe('role requests', () => {
  it('walks request, admin approval, and the new lead creating an event', async () => {
    const [student, admin] = await Promise.all([h.signUp('q.student@college.edu'), h.signUp('q.admin@college.edu', 'ADMIN')]);
    const c = await club('Requests Club');
    await h.as(student).post('/v1/role-requests', { clubId: c.id, note: 'x' }).expect(400); // note too short
    await h.as(student).post('/v1/role-requests', { clubId: c.id, note: 'I run the weekly meetups' }).expect(204);
    await h.as(student).post('/v1/role-requests', { clubId: c.id, note: 'Trying a second time' }).expect(409);
    expect((await h.as(student).get('/v1/role-requests/mine')).body?.club.id).toBe(c.id);
    await h.as(student).post('/v1/events', eventBody()).expect(403);

    const req = (await h.as(admin).get('/v1/admin/overview')).body.roleRequests.find((r: { club: { id: string } }) => r.club.id === c.id);
    await h.as(admin).post(`/v1/admin/role-requests/${req.id}/decision`, { approve: true }).expect(204);
    const me = (await h.as(student).get('/v1/me')).body;
    expect(me).toMatchObject({ role: 'club_lead', ledClubs: [{ id: c.id }] });
    await h.as(student).post('/v1/events', eventBody()).expect(201);
    await h.as(student).post('/v1/role-requests', { clubId: c.id, note: 'Already a lead though' }).expect(403);
    expect((await h.as(admin).get('/v1/admin/overview')).body.audit[0].text).toMatch(/Approved .* as lead of Requests Club/);
  });

  it('a declined request leaves the student a student', async () => {
    const [student, admin] = await Promise.all([h.signUp('q2.student@college.edu'), h.signUp('q2.admin@college.edu', 'ADMIN')]);
    const c = await club('Declined Club');
    await h.as(student).post('/v1/role-requests', { clubId: c.id, note: 'Please let me lead' }).expect(204);
    const req = (await h.as(admin).get('/v1/admin/overview')).body.roleRequests.find((r: { club: { id: string } }) => r.club.id === c.id);
    await h.as(admin).post(`/v1/admin/role-requests/${req.id}/decision`, { approve: false }).expect(204);
    expect((await h.as(student).get('/v1/me')).body.role).toBe('student');
  });
});

describe('posts, likes, comments, follows', () => {
  it('creates posts, likes idempotently, comments, and builds the following feed', async () => {
    const [a, b, admin] = await Promise.all([h.signUp('p.a@college.edu'), h.signUp('p.b@college.edu'), h.signUp('p.admin@college.edu', 'ADMIN')]);
    const post = (await h.as(a).post('/v1/posts', { body: 'Hello campus', category: 'general' }).expect(201)).body;
    expect(post).toMatchObject({ likes: 0, liked: false, official: false });
    await h.as(b).put(`/v1/posts/${post.id}/like`).expect(200);
    expect((await h.as(b).put(`/v1/posts/${post.id}/like`).expect(200)).body.likes).toBe(1); // idempotent
    await h.as(b).post(`/v1/posts/${post.id}/comments`, { body: 'Welcome!' }).expect(201);
    await h.as(b).post(`/v1/posts/${post.id}/comments`, { body: '   ' }).expect(400);
    const seen = (await h.as(b).get(`/v1/posts/${post.id}`)).body;
    expect(seen).toMatchObject({ likes: 1, liked: true, comments: 1 });
    expect((await h.as(a).get('/v1/notifications')).body.map((n: { kind: string }) => n.kind).sort()).toEqual(['comment', 'like']);

    expect((await h.as(b).get('/v1/feed?filter=following')).body.map((p: { id: string }) => p.id)).not.toContain(post.id);
    await h
      .as(b)
      .put(`/v1/users/${await h.idOf('p.a@college.edu')}/follow`)
      .expect(200);
    expect((await h.as(b).get('/v1/feed?filter=following')).body.map((p: { id: string }) => p.id)).toContain(post.id);

    await h.as(a).post('/v1/posts', { body: 'Official?', official: true }).expect(403);
    await h.as(a).post('/v1/posts', { body: 'As a club?', asClub: true }).expect(403);
    await h.as(a).post('/v1/posts', { body: 'Stolen image', imageKey: 'posts/someone-else/x.png' }).expect(400);
    const notice = (await h.as(admin).post('/v1/posts', { body: 'Campus closed Monday', official: true }).expect(201)).body;
    expect(notice.official).toBe(true);
    expect((await h.as(a).get('/v1/notifications')).body.some((n: { kind: string }) => n.kind === 'notice')).toBe(true);
    expect((await h.as(b).get('/v1/feed?filter=following')).body.map((p: { id: string }) => p.id)).toContain(notice.id);
  });

  it('keyword search finds posts, events and clubs', async () => {
    const t = await h.signUp('s.user@college.edu');
    await h.as(t).post('/v1/posts', { body: 'Anyone seen the zebracrossing petition?' }).expect(201);
    await club('Zebracrossing Society');
    const r = (await h.as(t).get('/v1/search?q=zebracrossing')).body;
    expect([r.posts.length, r.clubs.length]).toEqual([1, 1]);
    expect((await h.as(t).get('/v1/search?q=a')).body).toEqual({ posts: [], events: [], clubs: [] });
  });

  it('issues upload URLs only for images, with a key scoped to the user', async () => {
    const t = await h.signUp('u.user@college.edu');
    await h.as(t).post('/v1/uploads/presign', { contentType: 'text/html' }).expect(400);
    const r = (await h.as(t).post('/v1/uploads/presign', { contentType: 'image/png' }).expect(200)).body;
    expect(r.key).toMatch(new RegExp(`^posts/${await h.idOf('u.user@college.edu')}/.+\\.png$`));
    expect(r.uploadUrl).toContain('X-Amz-Signature');
  });
});

describe('reports and moderation', () => {
  it('walks report, admin review, hide, and the post disappearing everywhere', async () => {
    const [author, reporter, admin] = await Promise.all([
      h.signUp('m.author@college.edu'),
      h.signUp('m.reporter@college.edu'),
      h.signUp('m.admin@college.edu', 'ADMIN'),
    ]);
    const post = (await h.as(author).post('/v1/posts', { body: 'Buy cheap watches here' }).expect(201)).body;
    await h.as(author).post(`/v1/posts/${post.id}/report`, { reason: 'spam' }).expect(409); // own post
    await h.as(reporter).post(`/v1/posts/${post.id}/report`, { reason: 'nonsense' }).expect(400);
    await h.as(reporter).post(`/v1/posts/${post.id}/report`, { reason: 'spam' }).expect(204);
    await h.as(reporter).post(`/v1/posts/${post.id}/report`, { reason: 'spam' }).expect(204); // idempotent

    const queue = (await h.as(admin).get('/v1/admin/overview')).body.reports.filter((r: { post: { id: string } }) => r.post.id === post.id);
    expect(queue).toHaveLength(1);
    await h.as(reporter).post(`/v1/admin/reports/${queue[0].id}/decision`, { approve: true }).expect(403);
    await h.as(admin).post(`/v1/admin/reports/${queue[0].id}/decision`, { approve: true }).expect(204);

    await h.as(reporter).get(`/v1/posts/${post.id}`).expect(404);
    expect((await h.as(reporter).get('/v1/feed')).body.map((p: { id: string }) => p.id)).not.toContain(post.id);
    expect((await h.as(admin).get('/v1/admin/overview')).body.reports.filter((r: { post: { id: string } }) => r.post.id === post.id)).toHaveLength(0);
    expect((await h.as(admin).get('/v1/admin/overview')).body.audit[0].text).toMatch(/Hid a post \(spam\)/);
  });

  it('dismissing a report keeps the post', async () => {
    const [author, reporter, admin] = await Promise.all([
      h.signUp('m2.author@college.edu'),
      h.signUp('m2.reporter@college.edu'),
      h.signUp('m2.admin@college.edu', 'ADMIN'),
    ]);
    const post = (await h.as(author).post('/v1/posts', { body: 'A perfectly fine post' }).expect(201)).body;
    await h.as(reporter).post(`/v1/posts/${post.id}/report`, { reason: 'other' }).expect(204);
    const r = (await h.as(admin).get('/v1/admin/overview')).body.reports.find((x: { post: { id: string } }) => x.post.id === post.id);
    await h.as(admin).post(`/v1/admin/reports/${r.id}/decision`, { approve: false }).expect(204);
    await h.as(reporter).get(`/v1/posts/${post.id}`).expect(200);
  });

  it('suspension locks the user out at once, hides their posts, and can be reversed', async () => {
    const [victim, admin] = await Promise.all([h.signUp('x.victim@college.edu'), h.signUp('x.admin@college.edu', 'ADMIN')]);
    const post = (await h.as(victim).post('/v1/posts', { body: 'Soon to be hidden' }).expect(201)).body;
    const id = await h.idOf('x.victim@college.edu');
    await h
      .as(admin)
      .put(`/v1/admin/users/${await h.idOf('x.admin@college.edu')}/suspension`)
      .expect(400); // not yourself
    await h.as(admin).put(`/v1/admin/users/${id}/suspension`).expect(204);
    await h.as(victim).get('/v1/me').expect(401);
    await h.as(admin).get(`/v1/posts/${post.id}`).expect(404);
    await h.as(admin).del(`/v1/admin/users/${id}/suspension`).expect(204);
    await h.api().post('/v1/auth/login').send({ email: 'x.victim@college.edu', password: 'password123' }).expect(200);
  });
});

describe('OpenAPI', () => {
  it('serves a 3.1 document generated from the routes and their Zod schemas', async () => {
    const doc = (await h.api().get('/v1/openapi.json').expect(200)).body;
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.paths['/v1/auth/login'].post.requestBody.content['application/json'].schema.properties).toHaveProperty('password');
    expect(doc.paths['/v1/auth/login'].post.security).toEqual([]);
    expect(doc.paths['/v1/admin/overview'].get.description).toMatch(/ADMIN/);
    expect(doc.paths['/v1/events/{id}/rsvp'].put.parameters[0].name).toBe('id');
  });
});
