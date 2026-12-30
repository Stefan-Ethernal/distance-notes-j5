import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiError } from '../shared/api.js';

/** Answers every error as `{code, message}`, without internals. */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = toApiError(exception);
    if (status >= 500) {
      this.logger.error(exception);
    }
    if (response.headersSent) {
      response.end();
      return;
    }
    response.status(status).json(body);
  }
}

function toApiError(exception: unknown): { status: number; body: ApiError } {
  const status = exception instanceof HttpException ? exception.getStatus() : 500;
  if (status === 404) {
    return { status, body: { code: 'NOT_FOUND', message: 'There is nothing at this address.' } };
  }
  if (status >= 400 && status < 500) {
    return { status, body: { code: 'VALIDATION_ERROR', message: 'The request is not valid.' } };
  }
  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } };
}
