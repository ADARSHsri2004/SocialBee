import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { DecisionInput, RoleRequestInput } from '@socialbee/shared';
import { CurrentUser, Roles } from '../auth/auth.guard';
import { ZodPipe } from '../common/zod.pipe';
import type { User } from '../generated/prisma/client';
import { AdminService } from './admin.service';

@Controller()
export class RoleRequestsController {
  constructor(private admin: AdminService) {}
  @Get('role-requests/mine') mine(@CurrentUser() u: User) {
    return this.admin.myRoleRequest(u);
  }
  @Post('role-requests') @HttpCode(204) async create(@CurrentUser() u: User, @Body(new ZodPipe(RoleRequestInput)) b: RoleRequestInput) {
    await this.admin.requestRole(u, b);
  }
}

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private admin: AdminService) {}
  @Get('overview') overview() {
    return this.admin.overview();
  }
  @Post('role-requests/:id/decision') @HttpCode(204) async role(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Body(new ZodPipe(DecisionInput)) b: DecisionInput,
  ) {
    await this.admin.decideRole(u, id, b.approve);
  }
  @Post('events/:id/decision') @HttpCode(204) async event(@CurrentUser() u: User, @Param('id') id: string, @Body(new ZodPipe(DecisionInput)) b: DecisionInput) {
    await this.admin.decideEvent(u, id, b.approve);
  }
  // For reports, `approve: true` means "uphold the report and hide the post".
  @Post('reports/:id/decision') @HttpCode(204) async report(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Body(new ZodPipe(DecisionInput)) b: DecisionInput,
  ) {
    await this.admin.decideReport(u, id, b.approve);
  }
  @Put('users/:id/suspension') @HttpCode(204) async suspend(@CurrentUser() u: User, @Param('id') id: string) {
    await this.admin.setSuspended(u, id, true);
  }
  @Delete('users/:id/suspension') @HttpCode(204) async reinstate(@CurrentUser() u: User, @Param('id') id: string) {
    await this.admin.setSuspended(u, id, false);
  }
}
