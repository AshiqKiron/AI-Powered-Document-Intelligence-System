import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DocumentsModule } from '../documents/documents.module';
import { DOCUMENT_QUEUE } from '../jobs/job.constants';
import { DocumentProcessor } from '../jobs/document.processor';
import { ProcessingRunnerService } from '../jobs/processing-runner.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    BullModule.registerQueue({ name: DOCUMENT_QUEUE }),
    DocumentsModule,
  ],
  providers: [DocumentProcessor, ProcessingRunnerService],
})
export class WorkerModule {}