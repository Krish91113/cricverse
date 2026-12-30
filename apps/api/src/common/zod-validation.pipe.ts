import { BadRequestException, PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: firstIssue
          ? `${firstIssue.path.join('.') || 'body'}: ${firstIssue.message}`
          : 'Invalid request payload.',
      });
    }
    return parsed.data;
  }
}
