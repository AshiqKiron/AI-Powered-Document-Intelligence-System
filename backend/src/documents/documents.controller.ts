import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { DocumentsService } from './documents.service';
import { CorrectInvoiceDto } from './dto/correct-invoice.dto';
import { ListDocumentsQueryDto } from './dto/search-query.dto';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

@ApiTags('documents')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(
    FilesInterceptor('files', 20, {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  upload(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) {
      return { error: 'No files uploaded. Use field name "files".' };
    }
    return this.documentsService.createUploads(files);
  }

  @Get()
  list(@Query() query: ListDocumentsQueryDto) {
    return this.documentsService.list(query);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.documentsService.getById(id);
  }

  @Get(':id/status')
  status(@Param('id') id: string) {
    return this.documentsService.getJobStatus(id);
  }

  @Post(':id/reprocess')
  reprocess(@Param('id') id: string) {
    return this.documentsService.reprocess(id);
  }

  @Patch(':id/corrections')
  correct(@Param('id') id: string, @Body() body: CorrectInvoiceDto) {
    return this.documentsService.correctInvoice(id, body);
  }
}