import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { spawn } from 'child_process';
import * as path from 'path';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { PrismaService } from '../prisma/prisma.service';

class CrossVerifyDto {
  @IsUUID()
  leftDocumentId!: string;

  @IsUUID()
  rightDocumentId!: string;
}

@ApiTags('verification')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('verification')
export class CrossVerifyController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('cross-check')
  async crossCheck(@Body() body: CrossVerifyDto) {
    const [left, right] = await Promise.all([
      this.prisma.document.findUnique({ where: { id: body.leftDocumentId } }),
      this.prisma.document.findUnique({ where: { id: body.rightDocumentId } }),
    ]);
    if (!left?.extractedText || !right?.extractedText) {
      return { issues: [{ code: 'MISSING_TEXT', message: 'Both documents must be processed first', severity: 'ERROR' }] };
    }
    const pythonBin = process.env.PYTHON_BIN ?? 'python3';
    const processingRoot = path.resolve(process.cwd(), process.env.PROCESSING_ROOT ?? '../processing');
    const issues = await new Promise<unknown[]>((resolve, reject) => {
      const child = spawn(pythonBin, ['-m', 'processing.cross_cli'], {
        cwd: processingRoot,
        env: { ...process.env, PYTHONPATH: processingRoot },
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => {
        stdout += d.toString();
      });
      child.stderr.on('data', (d) => {
        stderr += d.toString();
      });
      child.on('error', reject);
      child.stdin.write(
        JSON.stringify({ left_text: left.extractedText, right_text: right.extractedText }),
      );
      child.stdin.end();
      child.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(stderr || 'Cross-check failed'));
          return;
        }
        try {
          resolve(JSON.parse(stdout.trim()));
        } catch {
          reject(new Error('Cross-check failed'));
        }
      });
    });
    return { leftDocumentId: body.leftDocumentId, rightDocumentId: body.rightDocumentId, issues };
  }
}