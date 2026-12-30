import { Module } from '@nestjs/common';
import { ConversionsModule } from './conversions/conversions.module.js';

@Module({ imports: [ConversionsModule] })
export class AppModule {}
