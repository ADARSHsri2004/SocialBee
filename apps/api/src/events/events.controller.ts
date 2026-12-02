import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { EventInput } from '@socialbee/shared';
import { CurrentUser } from '../auth/auth.guard';
import { ZodPipe } from '../common/zod.pipe';
import type { User } from '../generated/prisma/client';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private events: EventsService) {}
  @Get() list(@CurrentUser() u: User) {
    return this.events.list(u);
  }
  @Get(':id') get(@CurrentUser() u: User, @Param('id') id: string) {
    return this.events.get(u, id);
  }
  @Post() create(@CurrentUser() u: User, @Body(new ZodPipe(EventInput)) b: EventInput) {
    return this.events.create(u, b);
  }
  @Put(':id/rsvp') rsvp(@CurrentUser() u: User, @Param('id') id: string) {
    return this.events.setRsvp(u, id, true);
  }
  @Delete(':id/rsvp') cancel(@CurrentUser() u: User, @Param('id') id: string) {
    return this.events.setRsvp(u, id, false);
  }
  @Get(':id/attendees') attendees(@CurrentUser() u: User, @Param('id') id: string) {
    return this.events.attendees(u, id);
  }
}
