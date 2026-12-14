import 'reflect-metadata';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SKIP_CSRF_KEY } from './auth.decorators';
import { CsrfGuard } from './csrf.guard';

function contextWith(
  method: string,
  { cookie, header, skip }: { cookie?: string; header?: string; skip?: boolean } = {},
): ExecutionContext {
  const handler = () => undefined;
  if (skip) {
    Reflect.defineMetadata(SKIP_CSRF_KEY, true, handler);
  }
  class FakeController {}
  return {
    getHandler: () => handler,
    getClass: () => FakeController,
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        headers: header ? { 'x-csrf-token': header } : {},
        cookies: cookie ? { csrf_token: cookie } : {},
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('CsrfGuard', () => {
  const guard = new CsrfGuard(new Reflector());

  it('libera leituras', () => {
    expect(guard.canActivate(contextWith('GET'))).toBe(true);
  });

  it('exige cabeçalho igual ao cookie em requisições que alteram dados', () => {
    expect(() => guard.canActivate(contextWith('POST'))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextWith('POST', { cookie: 'abc' }))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(contextWith('POST', { cookie: 'abc', header: 'xyz' }))).toThrow(
      ForbiddenException,
    );
    expect(guard.canActivate(contextWith('POST', { cookie: 'abc', header: 'abc' }))).toBe(true);
  });

  it('respeita @SkipCsrf()', () => {
    expect(guard.canActivate(contextWith('POST', { skip: true }))).toBe(true);
  });
});
