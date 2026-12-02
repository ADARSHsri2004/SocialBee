import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminController, RoleRequestsController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({ imports: [AuthModule], providers: [AdminService], controllers: [RoleRequestsController, AdminController] })
export class AdminModule {}
