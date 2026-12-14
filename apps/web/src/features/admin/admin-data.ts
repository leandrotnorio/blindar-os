import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { AdminLoaded, RequestDetail, RequestList, RequestSummary } from './types';

/**
 * Leitura dos dados do painel, sempre no servidor, com o cookie da sessão.
 * Quem decide o que cada pessoa da equipe pode ver é a API, pelas permissões
 * do perfil; aqui só se trata a resposta.
 */
const apiBase = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

async function adminGet<T>(path: string): Promise<AdminLoaded<T>> {
  let status: number;
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await fetch(`${apiBase}/api${path}`, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: 'no-store',
    });
    if (response.ok) {
      return { state: 'ok', data: (await response.json()) as T };
    }
    status = response.status;
  } catch {
    return { state: 'indisponivel' };
  }
  if (status === 401) {
    redirect('/equipe/entrar?next=/admin');
  }
  if (status === 403) {
    return { state: 'sem-permissao' };
  }
  if (status === 404 || status === 400) {
    return { state: 'nao-encontrado' };
  }
  return { state: 'indisponivel' };
}

export function loadRequests(params: {
  filter?: string;
  category?: string;
  q?: string;
  page?: number;
}): Promise<AdminLoaded<RequestList>> {
  const query = new URLSearchParams();
  if (params.filter) {
    query.set('filter', params.filter);
  }
  if (params.category) {
    query.set('category', params.category);
  }
  if (params.q) {
    query.set('q', params.q);
  }
  if (params.page && params.page > 1) {
    query.set('page', String(params.page));
  }
  const suffix = query.size > 0 ? `?${query.toString()}` : '';
  return adminGet<RequestList>(`/admin/quote-requests${suffix}`);
}

export function loadRequestSummary(): Promise<AdminLoaded<RequestSummary>> {
  return adminGet<RequestSummary>('/admin/quote-requests/summary');
}

export function loadRequest(id: string): Promise<AdminLoaded<RequestDetail>> {
  return adminGet<RequestDetail>(`/admin/quote-requests/${encodeURIComponent(id)}`);
}
