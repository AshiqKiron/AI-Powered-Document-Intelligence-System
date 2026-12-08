import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('jobs')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':jobId')
  getJob(@Param('jobId') jobId: string) {
    return this.prisma.processingJob.findUnique({
      where: { id: jobId },
      include: { document: true },
    });
  }
}