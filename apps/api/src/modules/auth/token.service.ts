import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_TTL_SECONDS, type Role } from '@blindar/contracts';
import {
  ACCESS_AUDIENCE,
  JWT_ISSUER,
  MFA_AUDIENCE,
  MFA_PENDING_TTL_SECONDS,
} from './auth.constants';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  /** Só para o site decidir rotas. A API sempre relê os perfis do banco. */
  roles: Role[];
}

export type MfaPurpose = 'mfa' | 'mfa-setup';

export interface MfaPendingPayload {
  sub: string;
  purpose: MfaPurpose;
}

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  signAccess(payload: AccessTokenPayload): Promise<string> {
    return this.jwt.signAsync(
      { sid: payload.sid, roles: payload.roles },
      {
        subject: payload.sub,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        issuer: JWT_ISSUER,
        audience: ACCESS_AUDIENCE,
      },
    );
  }

  async verifyAccess(token: string): Promise<AccessTokenPayload | null> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: unknown; sid?: unknown; roles?: unknown }>(
        token,
        {
          issuer: JWT_ISSUER,
          audience: ACCESS_AUDIENCE,
          algorithms: ['HS256'],
        },
      );
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
        return null;
      }
      return {
        sub: payload.sub,
        sid: payload.sid,
        roles: Array.isArray(payload.roles) ? (payload.roles as Role[]) : [],
      };
    } catch {
      return null;
    }
  }

  signMfaPending(payload: MfaPendingPayload): Promise<string> {
    return this.jwt.signAsync(
      { purpose: payload.purpose },
      {
        subject: payload.sub,
        expiresIn: MFA_PENDING_TTL_SECONDS,
        issuer: JWT_ISSUER,
        audience: MFA_AUDIENCE,
      },
    );
  }

  async verifyMfaPending(token: string, purpose: MfaPurpose): Promise<string | null> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: unknown; purpose?: unknown }>(token, {
        issuer: JWT_ISSUER,
        audience: MFA_AUDIENCE,
        algorithms: ['HS256'],
      });
      return typeof payload.sub === 'string' && payload.purpose === purpose ? payload.sub : null;
    } catch {
      return null;
    }
  }
}
