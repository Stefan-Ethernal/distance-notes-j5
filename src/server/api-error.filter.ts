import { STATUS_CODES } from 'node:http';
import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiError } from '../shared/api.js';

/** Every 400 is about `km`: it is the only input the API takes. */
const INVALID_KM =
  'km must be a string with 1 to 6 digits and at most 2 decimals, for example "12.5".';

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
  if (status === 400) {
    return { status, body: { code: 'VALIDATION_ERROR', message: INVALID_KM } };
  }
  if (status === 404) {
    return { status, body: { code: 'NOT_FOUND', message: 'Not found.' } };
  }
  if (status > 400 && status < 500) {
    const reason = STATUS_CODES[status] ?? 'Request refused';
    // "Payload Too Large" becomes PAYLOAD_TOO_LARGE.
    const code = reason.toUpperCase().replaceAll(/[^A-Z]+/g, '_');
    return { status, body: { code, message: `${reason}.` } };
  }
  return {
    status: 500,
    body: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Try again.' },
  };
}
