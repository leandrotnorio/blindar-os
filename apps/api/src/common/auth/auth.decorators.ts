import { SetMetadata } from '@nestjs/common';
import type { Permission } from '@blindar/contracts';

export const IS_PUBLIC_KEY = 'auth:isPublic';
export const PERMISSIONS_KEY = 'auth:permissions';

/** Libera a rota sem autenticação. Use só onde for inevitável (saúde, login, cadastro). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Exige que o usuário autenticado tenha TODAS as permissões listadas. */
export const RequirePermissions = (...permissions: [Permission, ...Permission[]]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
