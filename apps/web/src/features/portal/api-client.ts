/**
 * Envio de dados do portal para a API, pelo proxy /api do próprio site.
 * O cookie de sessão vai junto automaticamente; o token CSRF é lido do cookie
 * "csrf_token" e enviado no cabeçalho, como a API exigirá a partir da Etapa 2.
 */

export interface SendResult<T = unknown> {
  ok: boolean;
  data?: T;
  message?: string;
}

function readCsrfToken(): string | undefined {
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

function messageFor(status: number): string {
  if (status === 401) {
    return 'Sua sessão expirou. Entre novamente para continuar.';
  }
  if (status === 403) {
    return 'Você não tem permissão para esta ação.';
  }
  if (status === 404 || status === 502 || status === 503) {
    return 'Este envio ainda não está disponível. O acesso de clientes será liberado em breve.';
  }
  if (status === 413) {
    return 'Os arquivos enviados são grandes demais.';
  }
  if (status === 429) {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';
  }
  return 'Não foi possível enviar agora. Tente novamente em instantes.';
}

export async function send<T = unknown>(
  path: string,
  body: FormData | Record<string, unknown>,
  method: 'POST' | 'PUT' | 'PATCH' = 'POST',
): Promise<SendResult<T>> {
  const headers: Record<string, string> = {};
  const csrf = readCsrfToken();
  if (csrf) {
    headers['x-csrf-token'] = csrf;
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
    if (!response.ok) {
      return { ok: false, message: messageFor(response.status) };
    }
    const text = await response.text();
    return { ok: true, data: text ? (JSON.parse(text) as T) : undefined };
  } catch {
    return { ok: false, message: 'Sem conexão com o servidor. Verifique sua internet.' };
  }
}
