import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import type { IStorageService } from './storage.service.interface';

const AVATAR_DIR = path.join(process.cwd(), 'uploads', 'avatars');

@Injectable()
export class LocalStorageService implements IStorageService {
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.get<string>('APP_URL') ?? 'http://localhost:3000';
    fs.mkdirSync(AVATAR_DIR, { recursive: true });
  }

  async upload(buffer: Buffer, filename: string, _mimetype: string): Promise<string> {
    const ext = path.extname(filename) || '.jpg';
    const storedName = `${randomUUID()}${ext}`;
    await fs.promises.writeFile(path.join(AVATAR_DIR, storedName), buffer);
    return `${this.baseUrl}/uploads/avatars/${storedName}`;
  }

  async delete(url: string): Promise<void> {
    const filename = url.split('/uploads/avatars/').pop();
    if (!filename) return;
    const filepath = path.join(AVATAR_DIR, filename);
    await fs.promises.unlink(filepath).catch(() => undefined);
  }
}
