import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.js';

const DEFAULT_PORT = 3000;

const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
configureApp(app);
// `||` and not `??`: an empty PORT, as copied from .env.example, means the default too.
await app.listen(Number(process.env['PORT'] || DEFAULT_PORT));
