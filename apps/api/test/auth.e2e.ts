import { startApp, type Harness } from './harness';

let h: Harness;
const api = () => h.api();
const lastCode = (to: string) => [...h.sent].reverse().find((m) => m.to === to)!.code;
const signUp = (email: string) => h.signUp(email);
const db = () => h.db;

beforeAll(async () => {
  h = await startApp();
});
afterAll(() => h?.stop());

describe('sign-up and OTP', () => {
  it('rejects non-college emails', async () => {
    await api().post('/v1/auth/signup').send({ name: 'Eve Outsider', email: 'eve@gmail.com', password: 'password123' }).expect(400);
  });

  it('verifies the OTP, returns tokens, and /me works with the access token', async () => {
    const t = await signUp('a1@college.edu');
    expect(t.accessToken).toBeTruthy();
    const me = await api().get('/v1/me').set('Authorization', `Bearer ${t.accessToken}`).expect(200);
    expect(me.body).toMatchObject({ email: 'a1@college.edu', role: 'student' });
  });

  it('rejects a wrong code and locks the code after 5 attempts', async () => {
    const email = 'a2@college.edu';
    await api().post('/v1/auth/signup').send({ name: 'Test Student', email, password: 'password123' }).expect(200);
    for (let i = 0; i < 5; i++) await api().post('/v1/auth/verify-otp').send({ email, code: '000000' }).expect(400);
    await api()
      .post('/v1/auth/verify-otp')
      .send({ email, code: lastCode(email) })
      .expect(400);
  });

  it('does not reveal whether a verified account exists and throttles resend', async () => {
    await signUp('a3@college.edu');
    await api().post('/v1/auth/signup').send({ name: 'Other Person', email: 'a3@college.edu', password: 'password123' }).expect(200);
    await api().post('/v1/auth/signup').send({ name: 'Test Student', email: 'a4@college.edu', password: 'password123' }).expect(200);
    await api().post('/v1/auth/signup').send({ name: 'Test Student', email: 'a4@college.edu', password: 'password123' }).expect(429);
  });
});

describe('login', () => {
  it('logs in a verified user and refuses wrong passwords and unverified accounts', async () => {
    await signUp('b1@college.edu');
    await api().post('/v1/auth/login').send({ email: 'b1@college.edu', password: 'password123' }).expect(200);
    await api().post('/v1/auth/login').send({ email: 'b1@college.edu', password: 'wrong-password' }).expect(401);
    await api().post('/v1/auth/login').send({ email: 'nobody@college.edu', password: 'password123' }).expect(401);
    await api().post('/v1/auth/signup').send({ name: 'Test Student', email: 'b2@college.edu', password: 'password123' }).expect(200);
    await api().post('/v1/auth/login').send({ email: 'b2@college.edu', password: 'password123' }).expect(401);
  });

  it('blocks a suspended user at login and on existing access tokens', async () => {
    const t = await signUp('b3@college.edu');
    await db().user.update({ where: { email: 'b3@college.edu' }, data: { suspendedAt: new Date() } });
    await api().get('/v1/me').set('Authorization', `Bearer ${t.accessToken}`).expect(401);
    await api().post('/v1/auth/login').send({ email: 'b3@college.edu', password: 'password123' }).expect(401);
    await api().post('/v1/auth/refresh').send({ refreshToken: t.refreshToken }).expect(401);
  });
});

describe('refresh rotation', () => {
  it('rotates tokens, and reusing an old refresh token revokes the whole family', async () => {
    const first = await signUp('c1@college.edu');
    const second = (await api().post('/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(200)).body;
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await api().post('/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(401); // replay
    await api().post('/v1/auth/refresh').send({ refreshToken: second.refreshToken }).expect(401); // family is dead
  });

  it('logout revokes the session', async () => {
    const t = await signUp('c2@college.edu');
    await api().post('/v1/auth/logout').send({ refreshToken: t.refreshToken }).expect(204);
    await api().post('/v1/auth/refresh').send({ refreshToken: t.refreshToken }).expect(401);
  });
});

describe('authorization', () => {
  it('requires a token on protected routes and leaves health public', async () => {
    await api().get('/v1/me').expect(401);
    await api().get('/v1/me').set('Authorization', 'Bearer not-a-token').expect(401);
    await api().get('/v1/health').expect(200);
  });
});
