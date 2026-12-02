import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PresignInput } from '@socialbee/shared';
import { ZodPipe } from '../common/zod.pipe';
import type { User } from '../generated/prisma/client';
import { CurrentUser } from '../auth/auth.guard';
import { StorageService } from './storage.service';

@Controller('uploads')
export class UploadsController {
  constructor(private storage: StorageService) {}
  @Post('presign')
  @HttpCode(200)
  presign(@CurrentUser() u: User, @Body(new ZodPipe(PresignInput)) b: PresignInput) {
    return this.storage.presignUpload(u.id, b.contentType);
  }
}
