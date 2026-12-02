import { z } from 'zod';

const Env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  COLLEGE_EMAIL_DOMAIN: z.string().default('iiitbh.ac.in'),
  MAIL_FROM: z.string().default('SocialBee <no-reply@socialbee.local>'),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().default(1025),
  RESEND_API_KEY: z.string().optional(),
  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  // Presigned URLs are signed for this host. In dev the Android emulator reaches the host machine at 10.0.2.2.
  S3_PUBLIC_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().default('socialbee-media'),
  S3_ACCESS_KEY: z.string().default('socialbee'),
  S3_SECRET_KEY: z.string().default('socialbee-secret'),
  S3_CREATE_BUCKET: z.enum(['true', 'false']).default('false'),
});
export type Env = z.infer<typeof Env>;

// Fail at boot, with every problem listed, rather than at the first request that needs a value.
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const r = Env.safeParse(source);
  if (!r.success) throw new Error(`Invalid environment:\n${r.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  return r.data;
}
export const ENV = Symbol('ENV');
