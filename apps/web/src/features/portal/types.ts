import type { ClientQuoteStatus } from '@blindar/contracts';
import type { CategoryId } from '@blindar/quote-rules';

/**
 * Formato dos dados que o portal recebe da API. Contém só informação comercial:
 * nunca custos, fornecedores ou margens. Valores em dinheiro chegam como texto
 * decimal (ex.: "2380.00") para não perder precisão.
 */
export interface PortalQuoteSummary {
  id: string;
  number: string;
  title: string;
  categoryId: CategoryId;
  status: ClientQuoteStatus;
  requestedAt: string;
  updatedAt: string;
  total?: string;
  validUntil?: string;
}

export interface PortalQuoteItem {
  description: string;
  specs: string[];
  quantity: number;
  measures?: string;
  total: string;
}

export interface PortalQuoteDetail extends PortalQuoteSummary {
  versionLabel?: string;
  issuedAt?: string;
  items: PortalQuoteItem[];
  servicesIncluded: string[];
  paymentTerms?: string;
  deliveryEstimate?: string;
  warranty?: string;
  notes?: string;
  /** Medidas informadas pelo cliente, ainda sem conferência técnica. */
  measuresArePreliminary: boolean;
  timeline: { status: ClientQuoteStatus; at?: string }[];
  /** A API só libera a decisão quando a versão foi emitida e validada tecnicamente. */
  canDecide: boolean;
  decision?: { kind: 'APROVADO' | 'RECUSADO'; at: string; reason?: string };
  pdfUrl?: string;
  /** Pedido de informação aberto pela equipe. */
  pendingQuestion?: string;
  /** Fotos e documentos enviados pelo cliente nesta solicitação. */
  attachments?: { id: string; name: string; sizeBytes: number; mimeType: string }[];
}

export interface PortalProject {
  id: string;
  quoteNumber: string;
  title: string;
  address: string;
  stages: { label: string; done: boolean; at?: string }[];
  nextStep?: string;
}

export interface PortalProfile {
  name: string;
  email: string;
  phone?: string;
  company?: { legalName: string; cnpj: string };
}

/** De onde vieram os dados exibidos. */
export type DataSource = 'api' | 'demo' | 'indisponivel';

export interface Loaded<T> {
  data: T;
  source: DataSource;
}
