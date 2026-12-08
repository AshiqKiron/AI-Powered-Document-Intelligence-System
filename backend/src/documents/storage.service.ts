import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class StorageService {
  private uploadRoot: string;

  constructor() {
    this.uploadRoot = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? '../uploads');
  }

  async ensureRoot() {
    await fs.mkdir(this.uploadRoot, { recursive: true });
  }

  async saveFile(originalName: string, buffer: Buffer): Promise<{ storagePath: string; checksum: string }> {
    await this.ensureRoot();
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const ext = path.extname(originalName) || '';
    const filename = `${checksum}${ext}`;
    const storagePath = path.join(this.uploadRoot, filename);
    try {
      await fs.access(storagePath);
    } catch {
      await fs.writeFile(storagePath, buffer);
    }
    return { storagePath, checksum };
  }

  resolvePath(storagePath: string): string {
    return path.isAbsolute(storagePath) ? storagePath : path.resolve(process.cwd(), storagePath);
  }
}