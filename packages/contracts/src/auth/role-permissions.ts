import { PERMISSIONS, STAFF_PERMISSIONS, type Permission } from './permissions';
import type { Role } from './roles';

const P = PERMISSIONS;

/**
 * Matriz de permissões por perfil, conforme o documento de arquitetura.
 * É gravada no banco pelo seed; a API sempre lê do banco.
 *
 * Separação de áreas: perfis internos nunca têm permissões do portal, e o
 * perfil CLIENTE só tem as do portal. Assim o administrador não entra no
 * portal do cliente e o cliente não entra no painel.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: STAFF_PERMISSIONS,
  COMERCIAL: [
    P.DASHBOARD_READ,
    P.CUSTOMER_READ,
    P.CUSTOMER_MANAGE,
    P.QUOTE_REQUEST_READ,
    P.QUOTE_REQUEST_MANAGE,
    P.MEASUREMENT_READ,
    P.MEASUREMENT_SCHEDULE,
    P.QUOTE_READ,
    P.QUOTE_SEND,
    P.QUOTE_DISCOUNT_REQUEST,
    P.QUOTE_DECIDE_ON_BEHALF,
    P.PROJECT_READ,
    P.CATALOG_READ,
    P.REPORT_COMMERCIAL_READ,
    P.ATTACHMENT_READ,
    P.ATTACHMENT_UPLOAD,
    P.PRIVACY_REQUEST_READ,
  ],
  ORCAMENTISTA: [
    P.DASHBOARD_READ,
    P.CUSTOMER_READ,
    P.QUOTE_REQUEST_READ,
    P.MEASUREMENT_READ,
    P.QUOTE_READ,
    P.QUOTE_COST_READ,
    P.QUOTE_COST_MANAGE,
    P.QUOTE_MARGIN_READ,
    P.QUOTE_ISSUE,
    P.QUOTE_DISCOUNT_REQUEST,
    P.PROJECT_READ,
    P.CATALOG_READ,
    P.CATALOG_MANAGE,
    P.SUPPLIER_READ,
    P.SUPPLIER_MANAGE,
    P.COST_CONFIG_READ,
    P.REPORT_COST_READ,
    P.ATTACHMENT_READ,
    P.ATTACHMENT_UPLOAD,
  ],
  TECNICO: [
    P.DASHBOARD_READ,
    P.CUSTOMER_READ,
    P.QUOTE_REQUEST_READ,
    P.MEASUREMENT_READ,
    P.MEASUREMENT_MANAGE,
    P.PROJECT_READ,
    P.PROJECT_UPDATE_STAGE,
    P.CATALOG_READ,
    P.ATTACHMENT_READ,
    P.ATTACHMENT_UPLOAD,
  ],
  CLIENTE: [P.PORTAL_ACCESS],
};

export const ROLE_NAMES: Record<Role, string> = {
  ADMIN: 'Administrador',
  COMERCIAL: 'Comercial',
  ORCAMENTISTA: 'Orçamentista',
  TECNICO: 'Técnico',
  CLIENTE: 'Cliente',
};
