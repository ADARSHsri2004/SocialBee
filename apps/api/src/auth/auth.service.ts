import { BadRequestException, HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes, randomInt } from 'node:crypto';
import type { LoginInput, SignupInput, VerifyOtpInput } from '@socialbee/shared';
import { ENV, type Env } from '../config/env';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { TokensService } from './tokens.service';
import { createHmac, timingSafeEqual } from 'node:crypto';

const OTP_TTL_MS = 10 * 60_000;
const OTP_COOLDOWN_MS = 60_000;
const OTP_MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  // Verified against when the email is unknown, so response time doesn't reveal which accounts exist.
  private dummyHash = argon2.hash(randomBytes(16).toString('hex'), { type: argon2.argon2id });
  constructor(
    private db: PrismaService,
    private mail: MailService,
    private tokens: TokensService,
    @Inject(ENV) private env: Env,
  ) {}

  private hmac(email: string, code: string) {
    return createHmac('sha256', this.env.JWT_SECRET).update(`${email}:${code}`).digest('hex');
  }

  async signup(i: SignupInput) {
    const email = i.email.toLowerCase();
    if (!email.endsWith(`@${this.env.COLLEGE_EMAIL_DOMAIN}`))
      throw new BadRequestException(`Use your college email ending in @${this.env.COLLEGE_EMAIL_DOMAIN}.`);
    const existing = await this.db.user.findUnique({ where: { email } });
    // Same response whether or not the account exists, so sign-up can't be used to probe who has joined.
    if (existing?.emailVerifiedAt) return { ok: true };
    const recent = await this.db.emailOtp.findFirst({ where: { email, createdAt: { gt: new Date(Date.now() - OTP_COOLDOWN_MS) } } });
    if (recent) throw new HttpException('Wait a minute before asking for another code.', HttpStatus.TOO_MANY_REQUESTS);
    const passwordHash = await argon2.hash(i.password, { type: argon2.argon2id });
    await this.db.user.upsert({
      where: { email },
      create: { email, name: i.name, passwordHash, department: 'Undeclared', year: 1 },
      update: { name: i.name, passwordHash },
    });
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.db.emailOtp.create({ data: { email, codeHash: this.hmac(email, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) } });
    await this.mail.sendOtp(email, code);
    return { ok: true };
  }

  async verifyOtp(i: VerifyOtpInput) {
    const email = i.email.toLowerCase();
    const otp = await this.db.emailOtp.findFirst({ where: { email, consumedAt: null }, orderBy: { createdAt: 'desc' } });
    const bad = new BadRequestException('That code is not right or has expired. Request a new one.');
    if (!otp || otp.expiresAt < new Date() || otp.attempts >= OTP_MAX_ATTEMPTS) throw bad;
    const ok = timingSafeEqual(Buffer.from(otp.codeHash), Buffer.from(this.hmac(email, i.code)));
    if (!ok) {
      await this.db.emailOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw bad;
    }
    const user = await this.db.user.findUnique({ where: { email } });
    if (!user) throw bad;
    await this.db.$transaction([
      this.db.emailOtp.update({ where: { id: otp.id }, data: { consumedAt: new Date() } }),
      this.db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
    ]);
    return this.tokens.issue(user);
  }

  async login(i: LoginInput) {
    const user = await this.db.user.findUnique({ where: { email: i.email.toLowerCase() } });
    const ok = await argon2.verify(user?.passwordHash ?? (await this.dummyHash), i.password).catch(() => false);
    if (!user || !ok) throw new UnauthorizedException('Email or password is incorrect.');
    if (!user.emailVerifiedAt) throw new UnauthorizedException('Confirm your email first. Sign up again to get a new code.');
    if (user.suspendedAt) throw new UnauthorizedException('This account is suspended. Contact the college admin office.');
    return this.tokens.issue(user);
  }

  refresh(token: string) {
    return this.tokens.rotate(token);
  }
  logout(token: string) {
    return this.tokens.revoke(token);
  }
}
