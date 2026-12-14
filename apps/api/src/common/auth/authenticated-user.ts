import type { Permission, Role } from '@blindar/contracts';

/**
 * Usuário anexado à requisição pelo AuthenticationGuard. As permissões são
 * resolvidas no servidor a partir dos perfis gravados no banco; nunca vêm do cliente.
 */
export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  permissions: Permission[];
  /** Preenchido para usuários com perfil CLIENTE: usado para isolar os dados. */
  customerId?: string;
  sessionId?: string;
}

export interface RequestWithUser {
  user?: AuthenticatedUser;
  cookies?: Record<string, string | undefined>;
}
