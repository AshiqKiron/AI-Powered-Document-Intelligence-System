import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.path.startsWith('/health') || req.path.startsWith('/api/docs')) {
      return true;
    }
    const header = process.env.API_KEY_HEADER ?? 'x-api-key';
    const keys = (process.env.API_KEYS ?? 'dev-key-change-me')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const provided = req.header(header);
    if (!provided || !keys.includes(provided)) {
      throw new UnauthorizedException('Invalid API key');
    }
    return true;
  }
}