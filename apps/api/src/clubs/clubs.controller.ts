import { Controller, Delete, Get, Param, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.guard';
import type { User } from '../generated/prisma/client';
import { PostsService } from '../posts/posts.service';
import { ClubsService } from './clubs.service';

@Controller()
export class ClubsController {
  constructor(
    private clubs: ClubsService,
    private posts: PostsService,
  ) {}
  @Get('clubs') list(@CurrentUser() u: User) {
    return this.clubs.list(u);
  }
  @Get('clubs/:id') get(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.get(u, id);
  }
  @Put('clubs/:id/follow') follow(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.setFollow(u, id, true);
  }
  @Delete('clubs/:id/follow') unfollow(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.setFollow(u, id, false);
  }

  @Get('users/:id') profile(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.profile(u, id);
  }
  @Get('users/:id/posts') userPosts(@CurrentUser() u: User, @Param('id') id: string) {
    return this.posts.byAuthor(u, id);
  }
  @Put('users/:id/follow') followUser(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.setFollowUser(u, id, true);
  }
  @Delete('users/:id/follow') unfollowUser(@CurrentUser() u: User, @Param('id') id: string) {
    return this.clubs.setFollowUser(u, id, false);
  }
}
