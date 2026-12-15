import {
  INTERNAL_ROLES,
  PERMISSIONS,
  PORTAL_PERMISSIONS,
  ROLE_PERMISSIONS,
  type Permission,
} from '@blindar/contracts';
import { accessAreaOf, permissionsForArea } from './access-area';

describe('separação entre painel e portal', () => {
  it('nenhum perfil interno tem permissão do portal na matriz', () => {
    for (const role of INTERNAL_ROLES) {
      const mixed = ROLE_PERMISSIONS[role].filter((p) => PORTAL_PERMISSIONS.includes(p));
      expect({ role, mixed }).toEqual({ role, mixed: [] });
    }
  });

  it('o perfil de cliente só tem permissões do portal', () => {
    expect(ROLE_PERMISSIONS.CLIENTE.every((p) => PORTAL_PERMISSIONS.includes(p))).toBe(true);
  });

  it('define a área pela presença de perfil interno', () => {
    expect(accessAreaOf(['CLIENTE'])).toBe('PORTAL');
    expect(accessAreaOf(['ADMIN'])).toBe('PAINEL');
    expect(accessAreaOf(['CLIENTE', 'COMERCIAL'])).toBe('PAINEL');
    expect(accessAreaOf([])).toBe('PORTAL');
  });

  it('corta permissões da outra área mesmo com vínculo errado no banco', () => {
    const mixed: Permission[] = [PERMISSIONS.PORTAL_ACCESS, PERMISSIONS.QUOTE_REQUEST_READ];
    expect(permissionsForArea(['ADMIN'], mixed)).toEqual([PERMISSIONS.QUOTE_REQUEST_READ]);
    expect(permissionsForArea(['CLIENTE'], mixed)).toEqual([PERMISSIONS.PORTAL_ACCESS]);
  });
});
