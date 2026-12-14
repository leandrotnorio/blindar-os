import {
  INTERNAL_ROLES,
  PORTAL_PERMISSIONS,
  type Permission,
  type Role,
} from '@blindar/contracts';

/**
 * Cada conta pertence a uma única área: painel da equipe ou portal do cliente.
 * Qualquer perfil interno define a conta como da equipe.
 */
export type AccessArea = 'PAINEL' | 'PORTAL';

export function accessAreaOf(roles: readonly Role[]): AccessArea {
  return roles.some((role) => INTERNAL_ROLES.includes(role)) ? 'PAINEL' : 'PORTAL';
}

/**
 * Segunda barreira da separação, além da matriz de permissões do seed: mesmo
 * que o banco tenha um vínculo errado, a conta da equipe nunca recebe
 * permissões do portal, e a conta de cliente só recebe as do portal.
 */
export function permissionsForArea(
  roles: readonly Role[],
  permissions: readonly Permission[],
): Permission[] {
  const portal = (permission: Permission) => PORTAL_PERMISSIONS.includes(permission);
  return accessAreaOf(roles) === 'PAINEL'
    ? permissions.filter((permission) => !portal(permission))
    : permissions.filter(portal);
}
