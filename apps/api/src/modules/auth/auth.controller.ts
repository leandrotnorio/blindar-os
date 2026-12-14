import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_COOKIES, type LoginNextStep, type MeResponse } from '@blindar/contracts';
import { Authenticated, CurrentUser, Public, SkipCsrf } from '../../common/auth/auth.decorators';
import type { AuthenticatedUser } from '../../common/auth/authenticated-user';
import { generateToken } from '../../common/crypto/secure-token';
import { Client, type ClientInfo } from '../../common/http/client-info';
import { ENV, type Env } from '../../config/env';
import {
  clearMfaPendingCookie,
  clearSessionCookies,
  setCsrfCookie,
  setMfaPendingCookie,
  setSessionCookies,
} from './auth.cookies';
import {
  EmailDto,
  LoginDto,
  MfaCodeDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from './auth.dto';
import { AuthService } from './auth.service';

const cookie = (req: Request, name: string): string | undefined => {
  const value = (req.cookies as Record<string, unknown> | undefined)?.[name];
  return typeof value === 'string' ? value : undefined;
};

const strict = (limit: number) => Throttle({ geral: { limit, ttl: 60_000 } });

@ApiTags('autenticação')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Entrega o token CSRF ao navegador. Chamado antes do primeiro envio de formulário. */
  @Public()
  @Get('csrf')
  csrf(@Req() req: Request, @Res({ passthrough: true }) res: Response): { csrfToken: string } {
    const existing = cookie(req, AUTH_COOKIES.CSRF);
    const token = existing && existing.length >= 32 ? existing : generateToken();
    setCsrfCookie(res, this.env, token);
    return { csrfToken: token };
  }

  @Public()
  @strict(5)
  @Post('register')
  @HttpCode(202)
  async register(
    @Body() dto: RegisterDto,
    @Client() client: ClientInfo,
  ): Promise<{ message: string }> {
    await this.auth.register(dto, client);
    return {
      message: 'Se os dados estiverem corretos, você vai receber um e-mail para confirmar a conta.',
    };
  }

  @Public()
  @strict(10)
  @Post('verify-email')
  @HttpCode(200)
  async verifyEmail(
    @Body() dto: TokenDto,
    @Client() client: ClientInfo,
  ): Promise<{ message: string }> {
    await this.auth.verifyEmail(dto.token, client);
    return { message: 'E-mail confirmado. Você já pode entrar.' };
  }

  @Public()
  @strict(5)
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginNextStep> {
    const result = await this.auth.login(dto, client);
    if ('session' in result) {
      setSessionCookies(res, this.env, result.session);
      return { next: 'DONE', redirectTo: result.session.redirectTo };
    }
    setMfaPendingCookie(res, this.env, result.mfaPending);
    return result.step;
  }

  @Public()
  @strict(5)
  @Post('mfa/setup')
  @HttpCode(200)
  startMfaSetup(@Req() req: Request) {
    return this.auth.startMfaSetup(cookie(req, AUTH_COOKIES.MFA_PENDING));
  }

  @Public()
  @strict(5)
  @Post('mfa/confirm')
  @HttpCode(200)
  async confirmMfaSetup(
    @Body() dto: MfaCodeDto,
    @Req() req: Request,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginNextStep> {
    const session = await this.auth.confirmMfaSetup(
      cookie(req, AUTH_COOKIES.MFA_PENDING),
      dto.code,
      client,
    );
    clearMfaPendingCookie(res, this.env);
    setSessionCookies(res, this.env, session);
    return { next: 'DONE', redirectTo: session.redirectTo };
  }

  @Public()
  @strict(5)
  @Post('mfa/verify')
  @HttpCode(200)
  async verifyMfa(
    @Body() dto: MfaCodeDto,
    @Req() req: Request,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginNextStep> {
    const session = await this.auth.verifyMfa(
      cookie(req, AUTH_COOKIES.MFA_PENDING),
      dto.code,
      client,
    );
    clearMfaPendingCookie(res, this.env);
    setSessionCookies(res, this.env, session);
    return { next: 'DONE', redirectTo: session.redirectTo };
  }

  /**
   * Troca o refresh token. Sem CSRF: só gira tokens da própria sessão, e o
   * cookie SameSite=Strict não é enviado por outros sites.
   */
  @Public()
  @SkipCsrf()
  @strict(30)
  @Post('refresh')
  @HttpCode(204)
  async refresh(
    @Req() req: Request,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    try {
      const tokens = await this.auth.refresh(cookie(req, AUTH_COOKIES.REFRESH), client);
      setSessionCookies(res, this.env, tokens);
    } catch (error) {
      if ((error as { status?: number }).status === 401) {
        clearSessionCookies(res, this.env);
      }
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request & { user?: AuthenticatedUser },
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(
      cookie(req, AUTH_COOKIES.REFRESH),
      req.user?.sessionId,
      req.user?.id,
      client,
    );
    clearSessionCookies(res, this.env);
  }

  @Authenticated()
  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logoutAll(user.id, client);
    clearSessionCookies(res, this.env);
  }

  @Public()
  @strict(3)
  @Post('password-reset')
  @HttpCode(202)
  async requestPasswordReset(
    @Body() dto: EmailDto,
    @Client() client: ClientInfo,
  ): Promise<{ message: string }> {
    await this.auth.requestPasswordReset(dto.email, client);
    return {
      message:
        'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.',
    };
  }

  @Public()
  @strict(5)
  @Post('password-reset/confirm')
  @HttpCode(200)
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Client() client: ClientInfo,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ message: string }> {
    await this.auth.resetPassword(dto.token, dto.password, client);
    clearSessionCookies(res, this.env);
    return { message: 'Senha alterada. Entre com a nova senha.' };
  }

  /** Dados da sessão atual. */
  @Authenticated()
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    return this.auth.me(user.id);
  }
}
