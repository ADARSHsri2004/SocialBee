import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { CommentInput, CreatePostInput, ReportInput } from '@socialbee/shared';
import { CurrentUser } from '../auth/auth.guard';
import { ZodPipe } from '../common/zod.pipe';
import type { User } from '../generated/prisma/client';
import { PostsService } from './posts.service';

@Controller()
export class PostsController {
  constructor(private posts: PostsService) {}
  @Get('feed') feed(@CurrentUser() u: User, @Query('filter') filter?: string) {
    return this.posts.feed(u, filter);
  }
  @Get('posts/:id') get(@CurrentUser() u: User, @Param('id') id: string) {
    return this.posts.get(u, id);
  }
  @Post('posts') create(@CurrentUser() u: User, @Body(new ZodPipe(CreatePostInput)) b: CreatePostInput) {
    return this.posts.create(u, b);
  }
  @Put('posts/:id/like') like(@CurrentUser() u: User, @Param('id') id: string) {
    return this.posts.setLike(u, id, true);
  }
  @Delete('posts/:id/like') unlike(@CurrentUser() u: User, @Param('id') id: string) {
    return this.posts.setLike(u, id, false);
  }
  @Get('posts/:id/comments') comments(@Param('id') id: string) {
    return this.posts.comments(id);
  }
  @Post('posts/:id/comments') comment(@CurrentUser() u: User, @Param('id') id: string, @Body(new ZodPipe(CommentInput)) b: CommentInput) {
    return this.posts.addComment(u, id, b);
  }
  @Post('posts/:id/report') @HttpCode(204) async report(@CurrentUser() u: User, @Param('id') id: string, @Body(new ZodPipe(ReportInput)) b: ReportInput) {
    await this.posts.report(u, id, b);
  }
}
