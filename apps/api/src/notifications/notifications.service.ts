import { Injectable } from '@nestjs/common';
import type { NotificationKind } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private db: PrismaService) {}

  notify(userIds: string | string[], kind: NotificationKind, text: string, targetPath: string) {
    const ids = [...new Set(Array.isArray(userIds) ? userIds : [userIds])];
    if (!ids.length) return Promise.resolve();
    return this.db.notification.createMany({ data: ids.map((userId) => ({ userId, kind, text, targetPath })) });
  }

  async list(userId: string) {
    const rows = await this.db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return rows.map((n) => ({
      id: n.id,
      kind: n.kind.toLowerCase(),
      text: n.text,
      targetPath: n.targetPath,
      read: !!n.readAt,
      createdAt: n.createdAt.toISOString(),
    }));
  }

  markAllRead(userId: string) {
    return this.db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }
}
