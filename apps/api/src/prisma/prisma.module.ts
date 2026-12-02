import { Global, Module } from '@nestjs/common';
import { ENV, loadEnv } from '../config/env';
import { PrismaService } from './prisma.service';

@Global()
@Module({ providers: [{ provide: ENV, useFactory: () => loadEnv() }, PrismaService], exports: [ENV, PrismaService] })
export class PrismaModule {}
