import { fileURLToPath } from 'node:url';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiErrorFilter } from './api-error.filter.js';

/** The built screen, beside the built server: `dist/web` next to `dist/server`. */
const WEB_ROOT = fileURLToPath(new URL('../web', import.meta.url));

/**
 * Everything `main.ts` and a test share. Create the application with `bodyParser: false`, so that
 * JSON is the only body format it reads.
 */
export function configureApp(app: NestExpressApplication): void {
  app.useStaticAssets(WEB_ROOT);
  app.useBodyParser('json');
  app.useGlobalFilters(new ApiErrorFilter());
  app.enableShutdownHooks();
}
