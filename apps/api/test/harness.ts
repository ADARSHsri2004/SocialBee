import { execSync } from 'node:child_process';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';

export type Tokens = { accessToken: string; refreshToken: string };

/** Boots the real app on a throwaway PostgreSQL container; outgoing mail is captured instead of sent. */
export async function startApp() {
  const pg: StartedPostgreSqlContainer = await new PostgreSqlContainer('postgres:17-alpine').start();
  Object.assign(process.env, {
    DATABASE_URL: pg.getConnectionUri(),
    JWT_SECRET: 'test-secret-test-secret-test-secret-123',
    NODE_ENV: 'test',
    COLLEGE_EMAIL_DOMAIN: 'college.edu',
  });
  execSync('npx prisma migrate deploy', { env: process.env, stdio: 'ignore' });
  const { AppModule } = await import('../src/app.module');
  const { MailService } = await import('../src/mail/mail.service');
  const { PrismaService } = await import('../src/prisma/prisma.service');
  const sent: { to: string; code: string }[] = [];
  const mod = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailService)
    .useValue({ sendOtp: async (to: string, code: string) => void sent.push({ to, code }) })
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.setGlobalPrefix('v1');
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const db = app.get(PrismaService);
  const api = () => request(app.getHttpServer());

  /** Full sign-up with OTP. Optionally sets the role directly in the database (roles are otherwise granted by admin approval). */
  async function signUp(email: string, role?: 'STUDENT' | 'CLUB_LEAD' | 'ADMIN', password = 'password123'): Promise<Tokens> {
    await api()
      .post('/v1/auth/signup')
      .send({ name: email.split('@')[0], email, password })
      .expect(200);
    const code = [...sent].reverse().find((m) => m.to === email)!.code;
    const t: Tokens = (await api().post('/v1/auth/verify-otp').send({ email, code }).expect(200)).body;
    if (role) await db.user.update({ where: { email }, data: { role } });
    return t;
  }
  const as = (t: Tokens) => ({
    get: (url: string) => api().get(url).set('Authorization', `Bearer ${t.accessToken}`),
    post: (url: string, body?: object) => api().post(url).set('Authorization', `Bearer ${t.accessToken}`).send(body),
    put: (url: string) => api().put(url).set('Authorization', `Bearer ${t.accessToken}`),
    del: (url: string) => api().delete(url).set('Authorization', `Bearer ${t.accessToken}`),
  });
  const idOf = async (email: string) => (await db.user.findUniqueOrThrow({ where: { email } })).id;
  const stop = async () => {
    await app.close();
    await pg.stop();
  };
  return { app, api, db, sent, signUp, as, idOf, stop };
}
export type Harness = Awaited<ReturnType<typeof startApp>>;
