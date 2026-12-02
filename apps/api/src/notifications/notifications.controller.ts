import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.guard';
import type { User } from '../generated/prisma/client';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private n: NotificationsService) {}
  @Get() list(@CurrentUser() u: User) {
    return this.n.list(u.id);
  }
  @Post('read') @HttpCode(204) async read(@CurrentUser() u: User) {
    await this.n.markAllRead(u.id);
  }
}
