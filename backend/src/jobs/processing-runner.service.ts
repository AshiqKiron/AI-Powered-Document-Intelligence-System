import { Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import * as path from 'path';

export interface PipelineResult {
  document_type: string;
  page_count?: number | null;
  extracted_text: string;
  extraction: Record<string, unknown>;
  validation_issues: Array<{
    code: string;
    message: string;
    severity: string;
    field_path?: string | null;
  }>;
  chunks?: Array<{ chunk_index: number; content: string }>;
  embeddings?: Array<{ chunk_index: number; embedding: number[] }>;
  status: string;
  error?: string | null;
}

@Injectable()
export class ProcessingRunnerService {
  private readonly logger = new Logger(ProcessingRunnerService.name);

  async run(documentId: string, filePath: string, mimeType: string): Promise<PipelineResult> {
    const pythonBin = process.env.PYTHON_BIN ?? 'python3';
    const processingRoot = path.resolve(
      process.cwd(),
      process.env.PROCESSING_ROOT ?? '../processing',
    );
    const args = [
      '-m',
      'processing.cli',
      '--document-id',
      documentId,
      '--file',
      filePath,
      '--mime',
      mimeType,
    ];

    return new Promise((resolve, reject) => {
      const child = spawn(pythonBin, args, {
        cwd: processingRoot,
        env: {
          ...process.env,
          PYTHONPATH: processingRoot,
        },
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
      child.on('close', (code) => {
        if (code !== 0) {
          this.logger.error(`Pipeline failed: ${stderr}`);
          reject(new Error(stderr || `Python pipeline exited with ${code}`));
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim()) as PipelineResult;
          resolve(parsed);
        } catch (e) {
          reject(new Error(`Invalid pipeline JSON: ${stdout}\n${stderr}`));
        }
      });
    });
  }
}