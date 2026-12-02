import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { ClubsController } from './clubs.controller';
import { ClubsService } from './clubs.service';

@Module({ imports: [PostsModule], providers: [ClubsService], controllers: [ClubsController] })
export class ClubsModule {}
