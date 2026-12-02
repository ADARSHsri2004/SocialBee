import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { SearchController } from './search.controller';

@Module({ imports: [PostsModule], controllers: [SearchController] })
export class SearchModule {}
