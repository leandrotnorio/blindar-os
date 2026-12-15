# BLINDAR OS

Sistema de gestão, orçamentos e relacionamento com clientes da **Blindar Vidros**.

Estado atual: **Etapa 2 — Banco de dados e autenticação.**
A arquitetura completa está no documento "BLINDAR OS — Arquitetura e plano de implementação"
e as decisões registradas ficam em [`docs/adr`](docs/adr).

## Estrutura

```
apps/
  web/        Next.js — portal do cliente (/portal) e painel administrativo (/admin)
  api/        NestJS — regras de negócio, cálculo e autorização (/api)
  worker/     BullMQ — PDF, e-mails e notificações
packages/
  contracts/  perfis, permissões, tipos e schemas Zod compartilhados
  db/         schema Prisma e migrations
  ui-tokens/  cores e tipografia (paleta oficial pendente)
  config/     tsconfig e ESLint compartilhados
infra/        docker-compose para desenvolvimento local
docs/         decisões de arquitetura (ADRs)
```

## Requisitos

- Node.js 22.12 ou superior (`.nvmrc`)
- pnpm 10 (`corepack enable` ativa a versão do `packageManager`)
- Docker (para PostgreSQL, Redis e armazenamento local)

## Primeira execução

```bash
corepack enable
pnpm install
cp .env.example .env
```

No `.env`, gere o segredo `JWT_ACCESS_SECRET` (o comando está comentado no próprio arquivo) e
preencha `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` com o
primeiro administrador. Depois:

```bash
pnpm infra:up                                           # PostgreSQL, Redis e Mailpit
pnpm --filter @blindar/db exec prisma migrate dev   # cria as tabelas
pnpm --filter @blindar/db seed                          # perfis, permissões e o admin
pnpm dev                                                # web em :3000, API em :4000, worker
```

Depois de subir:

- Site: http://localhost:3000 (entre com o admin do `.env`; depois da senha chega um
  código por e-mail, que localmente aparece no Mailpit)
- E-mails enviados (códigos de acesso, confirmação de conta, recuperação de senha): http://localhost:8025
- Saúde da API: http://localhost:3000/api/health
- Documentação da API (somente fora de produção): http://localhost:4000/api/docs

As proteções extras do banco (versões emitidas imutáveis, auditoria só com inserção)
estão em `packages/db/prisma/sql/protecoes.sql`, com as instruções no topo do arquivo.

## Autenticação

- Senhas com Argon2id; tokens de confirmação, recuperação e refresh guardados só como hash.
- Sessão em cookies HttpOnly e SameSite=Strict: acesso de 10 minutos e refresh de 14 dias,
  trocado a cada uso. Reuso de um refresh já trocado encerra a sessão inteira.
- CSRF por "double submit" (cookie `csrf_token` + cabeçalho `x-csrf-token`).
- 5 senhas erradas seguidas bloqueiam a conta por 15 minutos; limites de tentativas por IP.
- Equipe (ADMIN, COMERCIAL, ORÇAMENTISTA, TÉCNICO) entra sempre com segunda etapa: código de
  6 números por e-mail, válido por 10 minutos, uso único, no máximo 5 tentativas.
- Toda rota da API declara `@Public()`, `@Authenticated()` ou `@RequirePermissions(...)`.
- Login, falhas, bloqueios, MFA, troca de senha e logout ficam na tabela de auditoria.

## Portal do cliente

Telas em `apps/web/src/app/(portal)/portal` e `apps/web/src/app/(auth)`:
início, solicitar orçamento (formulário em etapas por categoria), orçamentos com
aprovação ou recusa, projetos, atendimento, minha conta, entrar, criar conta e
recuperar senha. Os formulários de cada categoria ficam em `packages/quote-rules`
e a mesma validação será usada pela API.

Com `PORTAL_DEMO=true` no `.env`, o portal abre sem login e com dados de demonstração,
sempre com aviso na tela. Em produção esse modo é ignorado.

## Comandos

| Comando          | O que faz                                      |
| ---------------- | ---------------------------------------------- |
| `pnpm dev`       | Sobe web, API e worker em modo desenvolvimento |
| `pnpm lint`      | ESLint em todos os pacotes                     |
| `pnpm typecheck` | Checagem de tipos TypeScript                   |
| `pnpm test`      | Testes unitários                               |
| `pnpm test:e2e`  | Testes E2E da API                              |
| `pnpm build`     | Build de produção                              |

## Regras do projeto

- Toda rota da API declara `@Public()` ou `@RequirePermissions(...)`; sem isso, responde 403.
- Regras comerciais e cálculos ficam na API, nunca em componentes React.
- Dinheiro em `Decimal`, nunca `float`. Medidas em milímetros inteiros.
- Nada de senha, token ou dado pessoal em log.
- `.env` nunca vai para o repositório.
- Dados de demonstração ficam separados e nunca rodam em produção.
