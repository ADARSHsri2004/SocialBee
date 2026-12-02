import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

// One validation path for every body: Zod schemas shared with the mobile app.
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private schema: ZodType<T>) {}
  transform(value: unknown): T {
    const r = this.schema.safeParse(value);
    if (!r.success)
      throw new BadRequestException({ message: 'Validation failed', issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
    return r.data;
  }
}
