import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIES, INTERNAL_ROLES, type Role } from '@blindar/contracts';

/**
 * Protege /portal e /admin. É só a primeira barreira, para mandar quem não
 * entrou para o login: a API confere sessão e permissões em toda requisição.
 *
 * Quando o token de acesso (10 min) expirou mas o refresh ainda vale, renova a
 * sessão aqui mesmo, antes de montar a página.
 */

const apiBase = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
const demo = process.env.NODE_ENV !== 'production' && process.env.PORTAL_DEMO === 'true';

/** Lê os perfis do token só para decidir a rota. Não é verificação de segurança. */
function rolesFrom(accessToken: string): Role[] | null {
  try {
    const payload = accessToken.split('.')[1];
    if (!payload) {
      return null;
    }
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      roles?: unknown;
      exp?: unknown;
    };
    if (typeof json.exp === 'number' && json.exp * 1000 < Date.now()) {
      return null;
    }
    return Array.isArray(json.roles) ? (json.roles as Role[]) : [];
  } catch {
    return null;
  }
}

async function refreshSession(
  request: NextRequest,
): Promise<{ response: NextResponse; roles: Role[] } | null> {
  try {
    const result = await fetch(`${apiBase}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        cookie: request.headers.get('cookie') ?? '',
        'x-forwarded-for': request.headers.get('x-forwarded-for') ?? '',
        'user-agent': request.headers.get('user-agent') ?? '',
      },
      cache: 'no-store',
    });
    if (result.status !== 204) {
      return null;
    }

    const setCookies = result.headers.getSetCookie();
    const fresh = new Map<string, string>();
    for (const line of setCookies) {
      const [pair] = line.split(';');
      const index = pair?.indexOf('=') ?? -1;
      if (pair && index > 0) {
        fresh.set(pair.slice(0, index), pair.slice(index + 1));
      }
    }
    const access = fresh.get(AUTH_COOKIES.ACCESS);
    const roles = access ? rolesFrom(access) : null;
    if (!access || !roles) {
      return null;
    }

    // A página montada agora já usa os cookies novos…
    const cookies = new Map(request.cookies.getAll().map((cookie) => [cookie.name, cookie.value]));
    fresh.forEach((value, name) => cookies.set(name, value));
    const headers = new Headers(request.headers);
    headers.set('cookie', [...cookies].map(([name, value]) => `${name}=${value}`).join('; '));
    const response = NextResponse.next({ request: { headers } });
    // …e o navegador recebe os mesmos cookies para as próximas requisições
    setCookies.forEach((line) => response.headers.append('set-cookie', line));
    return { response, roles };
  } catch {
    return null;
  }
}

function toLogin(request: NextRequest, isPortal: boolean): NextResponse {
  // Cada área tem a sua tela de acesso
  const url = new URL(isPortal ? '/entrar' : '/equipe/entrar', request.url);
  url.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isPortal = pathname === '/portal' || pathname.startsWith('/portal/');

  if (demo && isPortal) {
    return NextResponse.next();
  }

  const access = request.cookies.get(AUTH_COOKIES.ACCESS)?.value;
  let roles = access ? rolesFrom(access) : null;
  let response: NextResponse | undefined;

  if (!roles && request.cookies.get(AUTH_COOKIES.REFRESH)?.value) {
    const refreshed = await refreshSession(request);
    if (refreshed) {
      roles = refreshed.roles;
      response = refreshed.response;
    }
  }

  if (!roles) {
    return toLogin(request, isPortal);
  }

  // Cada conta tem uma única área, a mesma regra da API: com qualquer perfil
  // interno é equipe (só /admin); sem perfil interno é cliente (só /portal)
  const internal = roles.some((role) => INTERNAL_ROLES.includes(role));
  if (!isPortal && !internal) {
    return NextResponse.redirect(new URL('/portal', request.url));
  }
  if (isPortal && internal) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  return response ?? NextResponse.next();
}

export const config = {
  matcher: ['/portal', '/portal/:path*', '/admin', '/admin/:path*'],
};
