import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { AuthTokens } from '@socialbee/shared';
import { PrismaService } from '../prisma/prisma.service';

const REFRESH_DAYS = 30;
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class TokensService {
  constructor(
    private jwt: JwtService,
    private db: PrismaService,
  ) {}

  /** Issues an access JWT (15 min) and an opaque refresh token. Only the refresh token's hash is stored. */
  async issue(user: { id: string; role: string }, familyId: string = randomUUID()): Promise<AuthTokens> {
    const refreshToken = randomBytes(32).toString('base64url');
    await this.db.refreshToken.create({
      data: { userId: user.id, familyId, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5) },
    });
    return { accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }), refreshToken };
  }

  /** Rotation: each refresh token works once. Presenting a used one means theft, so the whole family dies. */
  async rotate(refreshToken: string): Promise<AuthTokens> {
    const row = await this.db.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) }, include: { user: true } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) throw new UnauthorizedException('Session expired. Log in again.');
    if (row.usedAt) {
      await this.db.refreshToken.updateMany({ where: { familyId: row.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
      throw new UnauthorizedException('Session expired. Log in again.');
    }
    if (row.user.suspendedAt) throw new UnauthorizedException('This account is suspended.');
    // Atomic claim: if two requests race with the same token, only one wins.
    const claimed = await this.db.refreshToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) throw new UnauthorizedException('Session expired. Log in again.');
    return this.issue(row.user, row.familyId);
  }

  async revoke(refreshToken: string) {
    const row = await this.db.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
    if (row) await this.db.refreshToken.updateMany({ where: { familyId: row.familyId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  revokeAllFor(userId: string) {
    return this.db.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}
