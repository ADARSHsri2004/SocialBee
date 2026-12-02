import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private db: PrismaService) {}
  @Public() @Get() async check() {
    await this.db.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
