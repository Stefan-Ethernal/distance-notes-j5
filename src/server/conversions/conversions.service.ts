import { Inject, Injectable } from '@nestjs/common';
import type { Database } from '../../prisma/db.js';
import type { Conversion } from '../../shared/api.js';
import { kmToMiles } from '../../shared/conversion.js';
import { DATABASE } from '../database.module.js';

const LIST_LENGTH = 10;

interface ConversionRow {
  id: number;
  km: string;
  miles: string;
  createdAt: Date;
}

@Injectable()
export class ConversionsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** Expects a `km` the caller has checked with `isValidKm`. */
  async create(km: string): Promise<Conversion> {
    const row = await this.database.orm.public.Conversion.create({ km, miles: kmToMiles(km) });
    return toConversion(row);
  }

  /** The last conversions, newest first. */
  async listLatest(): Promise<Conversion[]> {
    const rows = await this.database.orm.public.Conversion.orderBy((conversion) =>
      conversion.id.desc(),
    )
      .limit(LIST_LENGTH)
      .all();
    return rows.map(toConversion);
  }
}

function toConversion({ id, km, miles, createdAt }: ConversionRow): Conversion {
  return { id, km, miles, createdAt: createdAt.toISOString() };
}
