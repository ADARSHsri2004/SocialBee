import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LoginInput, ProfileInput, RefreshInput, SignupInput, VerifyOtpInput } from '@socialbee/shared';
import { ZodPipe } from '../common/zod.pipe';
import { PrismaService } from '../prisma/prisma.service';
import type { User } from '../generated/prisma/client';
import { CurrentUser, Public } from './auth.guard';
import { AuthService } from './auth.service';

const view = (u: User, ledClubs: { id: string; name: string }[] = []) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  department: u.department,
  year: u.year,
  role: u.role.toLowerCase(),
  ledClubs,
});

// Credential endpoints get a much tighter limit than the global default.
const AUTH_LIMIT = Throttle({ default: { limit: 10, ttl: 60_000 } });

@Controller()
export class AuthController {
  constructor(
    private auth: AuthService,
    private db: PrismaService,
  ) {}

  @Public()
  @AUTH_LIMIT
  @Post('auth/signup')
  @HttpCode(200)
  signup(@Body(new ZodPipe(SignupInput)) b: SignupInput) {
    return this.auth.signup(b);
  }

  @Public()
  @AUTH_LIMIT
  @Post('auth/verify-otp')
  @HttpCode(200)
  verify(@Body(new ZodPipe(VerifyOtpInput)) b: VerifyOtpInput) {
    return this.auth.verifyOtp(b);
  }

  @Public()
  @AUTH_LIMIT
  @Post('auth/login')
  @HttpCode(200)
  login(@Body(new ZodPipe(LoginInput)) b: LoginInput) {
    return this.auth.login(b);
  }

  @Public()
  @AUTH_LIMIT
  @Post('auth/refresh')
  @HttpCode(200)
  refresh(@Body(new ZodPipe(RefreshInput)) b: RefreshInput) {
    return this.auth.refresh(b.refreshToken);
  }

  @Public()
  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Body(new ZodPipe(RefreshInput)) b: RefreshInput) {
    await this.auth.logout(b.refreshToken);
  }

  @Get('me')
  async me(@CurrentUser() u: User) {
    const led = await this.db.clubLead.findMany({ where: { userId: u.id }, include: { club: { select: { id: true, name: true } } } });
    return view(
      u,
      led.map((l) => l.club),
    );
  }

  @Patch('me')
  async update(@CurrentUser() u: User, @Body(new ZodPipe(ProfileInput)) b: ProfileInput) {
    return this.me(await this.db.user.update({ where: { id: u.id }, data: b }));
  }
}
