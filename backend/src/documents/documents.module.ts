import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DOCUMENT_QUEUE } from '../jobs/job.constants';
import { CrossVerifyController } from './cross-verify.controller';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { StorageService } from './storage.service';

@Module({
  imports: [
    AuthModule,
    BullModule.registerQueue({ name: DOCUMENT_QUEUE }),
  ],
  controllers: [DocumentsController, CrossVerifyController],
  providers: [DocumentsService, StorageService],
  exports: [DocumentsService, StorageService],
})
export class DocumentsModule {}