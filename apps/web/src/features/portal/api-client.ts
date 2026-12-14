/**
 * Envio de dados para a API, pelo proxy /api do próprio site.
 * O cookie de sessão vai junto automaticamente. O token CSRF é lido do cookie
 * "csrf_token" e enviado no cabeçalho; se ainda não existir, é pedido antes.
 */
import { AUTH_COOKIES, CSRF_HEADER } from '@blindar/contracts';

export interface SendResult<T = unknown> {
  ok: boolean;
  status: number;
  data?: T;
  message?: string;
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

async function csrfToken(): Promise<string | undefined> {
  const existing = readCookie(AUTH_COOKIES.CSRF);
  if (existing) {
    return existing;
  }
  try {
    const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    if (response.ok) {
      const body = (await response.json()) as { csrfToken?: string };
      return body.csrfToken;
    }
  } catch {
    // Sem conexão: o envio abaixo mostra a mensagem adequada
  }
  return undefined;
}

function fallbackMessage(status: number): string {
  if (status === 401) {
    return 'Sua sessão expirou. Entre novamente para continuar.';
  }
  if (status === 403) {
    return 'Você não tem permissão para esta ação.';
  }
  if (status === 404 || status === 502 || status === 503) {
    return 'Este recurso ainda não está disponível.';
  }
  if (status === 413) {
    return 'Os arquivos enviados são grandes demais.';
  }
  if (status === 429) {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';
  }
  return 'Não foi possível enviar agora. Tente novamente em instantes.';
}

/** Mensagem que a própria API escreveu para o usuário (erros 4xx de regra de negócio). */
function apiMessage(body: unknown): string | undefined {
  const message = (body as { message?: unknown } | null)?.message;
  if (typeof message === 'string') {
    return message;
  }
  if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
    return message.join(' ');
  }
  return undefined;
}

export async function send<T = unknown>(
  path: string,
  body: FormData | Record<string, unknown> = {},
  method: 'POST' | 'PUT' | 'PATCH' = 'POST',
): Promise<SendResult<T>> {
  const headers: Record<string, string> = {};
  const csrf = await csrfToken();
  if (csrf) {
    headers[CSRF_HEADER] = csrf;
  }
  if (!(body instanceof FormData)) {
    headers['content-type'] = 'application/json';
  }

  try {
    const response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
      credentials: 'same-origin',
    });
    const text = await response.text();
    let parsed: unknown;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!response.ok) {
      const useApiMessage = [400, 401, 403, 409, 422].includes(response.status);
      return {
        ok: false,
        status: response.status,
        message:
          (useApiMessage ? apiMessage(parsed) : undefined) ?? fallbackMessage(response.status),
      };
    }
    return { ok: true, status: response.status, data: parsed as T };
  } catch {
    return { ok: false, status: 0, message: 'Sem conexão com o servidor. Verifique sua internet.' };
  }
}

/** Só aceita destinos internos, para que o link de login não mande ninguém para outro site. */
export function safeRedirect(target: string | null | undefined, fallback: string): string {
  if (target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')) {
    return target;
  }
  return fallback;
}
