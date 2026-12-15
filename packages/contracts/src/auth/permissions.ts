/**
 * Permissões granulares. O vínculo perfil → permissões fica no banco (Etapa 2),
 * conforme a matriz de permissões do documento de arquitetura, e é sempre
 * resolvido pela API.
 */
export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard.read',
  DASHBOARD_FINANCIAL_READ: 'dashboard.financial.read',

  CUSTOMER_READ: 'customer.read',
  CUSTOMER_MANAGE: 'customer.manage',

  QUOTE_REQUEST_READ: 'quoteRequest.read',
  QUOTE_REQUEST_MANAGE: 'quoteRequest.manage',

  MEASUREMENT_READ: 'measurement.read',
  MEASUREMENT_SCHEDULE: 'measurement.schedule',
  MEASUREMENT_MANAGE: 'measurement.manage',

  QUOTE_READ: 'quote.read',
  QUOTE_COST_READ: 'quote.cost.read',
  QUOTE_COST_MANAGE: 'quote.cost.manage',
  QUOTE_MARGIN_READ: 'quote.margin.read',
  QUOTE_ISSUE: 'quote.issue',
  QUOTE_SEND: 'quote.send',
  QUOTE_DISCOUNT_REQUEST: 'quote.discount.request',
  QUOTE_DISCOUNT_APPROVE: 'quote.discount.approve',
  QUOTE_DECIDE_ON_BEHALF: 'quote.decideOnBehalf',

  PROJECT_READ: 'project.read',
  PROJECT_UPDATE_STAGE: 'project.updateStage',
  PROJECT_MANAGE: 'project.manage',

  CATALOG_READ: 'catalog.read',
  CATALOG_MANAGE: 'catalog.manage',

  SUPPLIER_READ: 'supplier.read',
  SUPPLIER_MANAGE: 'supplier.manage',

  COST_CONFIG_READ: 'costConfig.read',
  COST_CONFIG_MANAGE: 'costConfig.manage',

  REPORT_COMMERCIAL_READ: 'report.commercial.read',
  REPORT_COST_READ: 'report.cost.read',

  USER_MANAGE: 'user.manage',
  AUDIT_READ: 'audit.read',

  PRIVACY_REQUEST_READ: 'privacy.read',
  PRIVACY_REQUEST_MANAGE: 'privacy.manage',

  ATTACHMENT_READ: 'attachment.read',
  ATTACHMENT_UPLOAD: 'attachment.upload',

  // Permissões do portal: sempre limitadas aos registros do próprio cliente
  PORTAL_ACCESS: 'portal.access',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

/** Permissões exclusivas do portal do cliente. Nenhum perfil interno pode tê-las. */
export const PORTAL_PERMISSIONS: readonly Permission[] = [PERMISSIONS.PORTAL_ACCESS];

/** Tudo o que a equipe interna pode receber: todas as permissões, menos as do portal. */
export const STAFF_PERMISSIONS: readonly Permission[] = ALL_PERMISSIONS.filter(
  (permission) => !PORTAL_PERMISSIONS.includes(permission),
);
