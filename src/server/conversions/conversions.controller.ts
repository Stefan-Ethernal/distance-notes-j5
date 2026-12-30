import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { CONVERSIONS_PATH } from '../../shared/api.js';
import type { Conversion } from '../../shared/api.js';
import { isValidKm } from '../../shared/conversion.js';
import { ConversionsService } from './conversions.service.js';

@Controller(CONVERSIONS_PATH)
export class ConversionsController {
  constructor(private readonly conversions: ConversionsService) {}

  /** The body is `undefined` when it is missing or not `application/json`. */
  @Post()
  async create(@Body() body: unknown): Promise<Conversion> {
    const km = typeof body === 'object' && body !== null && 'km' in body ? body.km : undefined;
    if (!isValidKm(km)) {
      throw new BadRequestException();
    }
    return this.conversions.create(km);
  }

  @Get()
  async list(): Promise<Conversion[]> {
    return this.conversions.listLatest();
  }
}
