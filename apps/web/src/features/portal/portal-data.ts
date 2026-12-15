import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { DEMO_PROFILE, DEMO_PROJECTS, DEMO_QUOTES } from './demo-data';
import type {
  Loaded,
  PortalProfile,
  PortalProject,
  PortalQuoteDetail,
  PortalQuoteSummary,
} from './types';

/**
 * Leitura dos dados do portal, sempre no servidor. A API identifica o cliente
 * pela sessão (cookie) e só devolve registros dele: o portal nunca envia IDs de
 * cliente. Modo de demonstração nunca vale em produção.
 */
export const isPortalDemo =
  process.env.NODE_ENV !== 'production' && process.env.PORTAL_DEMO === 'true';

const apiBase = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

async function apiGet<T>(path: string): Promise<T | null> {
  let unauthorized = false;
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await fetch(`${apiBase}/api${path}`, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: 'no-store',
    });
    if (response.status === 401) {
      unauthorized = true;
    } else if (response.ok) {
      return (await response.json()) as T;
    }
  } catch {
    return null;
  }
  if (unauthorized) {
    // Sessão expirada ou encerrada em outro lugar
    redirect('/entrar');
  }
  return null;
}

function toSummary(quote: PortalQuoteDetail): PortalQuoteSummary {
  const { id, number, title, categoryId, status, requestedAt, updatedAt, total, validUntil } =
    quote;
  return { id, number, title, categoryId, status, requestedAt, updatedAt, total, validUntil };
}

export async function loadQuotes(): Promise<Loaded<PortalQuoteSummary[]>> {
  if (isPortalDemo) {
    return { data: DEMO_QUOTES.map(toSummary), source: 'demo' };
  }
  const data = await apiGet<PortalQuoteSummary[]>('/portal/quotes');
  return data ? { data, source: 'api' } : { data: [], source: 'indisponivel' };
}

export async function loadQuote(id: string): Promise<Loaded<PortalQuoteDetail | null>> {
  if (isPortalDemo) {
    return { data: DEMO_QUOTES.find((quote) => quote.id === id) ?? null, source: 'demo' };
  }
  const data = await apiGet<PortalQuoteDetail>(`/portal/quotes/${encodeURIComponent(id)}`);
  return data ? { data, source: 'api' } : { data: null, source: 'indisponivel' };
}

export async function loadProjects(): Promise<Loaded<PortalProject[]>> {
  if (isPortalDemo) {
    return { data: DEMO_PROJECTS, source: 'demo' };
  }
  const data = await apiGet<PortalProject[]>('/portal/projects');
  return data ? { data, source: 'api' } : { data: [], source: 'indisponivel' };
}

export async function loadProfile(): Promise<Loaded<PortalProfile | null>> {
  if (isPortalDemo) {
    return { data: DEMO_PROFILE, source: 'demo' };
  }
  const data = await apiGet<PortalProfile>('/portal/profile');
  return data ? { data, source: 'api' } : { data: null, source: 'indisponivel' };
}
