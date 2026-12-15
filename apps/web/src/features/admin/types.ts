import type { ClientQuoteStatus, QuoteStatus, RequestInboxFilter } from '@blindar/contracts';
import type { CategoryId } from '@blindar/quote-rules';

export interface DescribedField {
  label: string;
  value: string;
  needsGuidance?: boolean;
}

export interface RequestListItem {
  id: string;
  number: string;
  status: QuoteStatus;
  statusLabel: string;
  categoryId: CategoryId;
  type: string;
  categoryName: string;
  typeName: string;
  title: string;
  customerName: string;
  city?: string;
  needsOnSiteMeasurement: boolean;
  timeline?: string;
  attachmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RequestList {
  page: number;
  pageSize: number;
  total: number;
  items: RequestListItem[];
}

export interface RequestSummary {
  filters: Record<RequestInboxFilter, number>;
  total: number;
}

export interface RequestDetail {
  id: string;
  number: string;
  status: QuoteStatus;
  statusLabel: string;
  clientStatus: ClientQuoteStatus;
  createdAt: string;
  updatedAt: string;
  categoryId: CategoryId;
  type: string;
  categoryName: string;
  typeName: string;
  title: string;
  modelDescription?: string;
  environment: string;
  details: DescribedField[];
  technicalNote?: string;
  needsOnSiteMeasurement: boolean;
  items: { quantity: number; description?: string; measures?: string }[];
  address: {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    district?: string;
    city?: string;
    state?: string;
  };
  planning: DescribedField[];
  visit: DescribedField[];
  notes?: string;
  customer: {
    name: string;
    legalName?: string;
    isCompany: boolean;
    email: string;
    phone?: string;
    requestCount: number;
  };
  attachments: {
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    sentByClient: boolean;
    createdAt: string;
  }[];
  history: {
    from?: QuoteStatus;
    to: QuoteStatus;
    label: string;
    note?: string;
    by: string;
    at: string;
  }[];
  nextStatuses: { status: QuoteStatus; label: string; noteRequired: boolean }[];
}

/** Resultado de uma leitura: dados, sem permissão ou API fora do ar. */
export type AdminLoaded<T> =
  | { state: 'ok'; data: T }
  | { state: 'sem-permissao' }
  | { state: 'nao-encontrado' }
  | { state: 'indisponivel' };
