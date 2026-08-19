import { Injectable, CanActivate, ExecutionContext, BadRequestException } from '@nestjs/common';

interface RateLimitRecord {
  count: number;
  timestamp: number;
}

@Injectable()
export class RateLimitPerKeyGuard implements CanActivate {
  private readonly store = new Map<string, RateLimitRecord>();
  private readonly windowMs = 60000;
  private readonly maxRequests = 5;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const identifier = this.getIdentifier(request);
    
    const now = Date.now();
    const existing = this.store.get(identifier);

    if (!existing || now - existing.timestamp > this.windowMs) {
      this.store.set(identifier, { count: 1, timestamp: now });
      return true;
    }

    if (existing.count >= this.maxRequests) {
      throw new BadRequestException('Too many requests. Please try again later.');
    }

    existing.count++;
    return true;
  }

  private getIdentifier(request: any): string {
    const ip = request.ip || request.connection?.remoteAddress;
    const username = request.body?.username || '';
    const email = request.body?.email || '';
    return `${ip}-${username}-${email}`;
  }
}