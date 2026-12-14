import type { Permission, Role } from '@blindar/contracts';

/**
 * Usuário anexado à requisição pela autenticação (implementada na Etapa 2).
 * As permissões são resolvidas no servidor a partir dos perfis; nunca vêm do cliente.
 */
export interface AuthenticatedUser {
  id: string;
  roles: Role[];
  permissions: Permission[];
  /** Preenchido apenas para usuários com perfil CLIENTE: usado para isolar os dados. */
  customerId?: string;
}

export interface RequestWithUser {
  user?: AuthenticatedUser;
}
