# BLINDAR OS

Sistema de gestão, orçamentos e relacionamento com clientes da **Blindar Vidros**.

Estado atual: **Etapa 1 — Arquitetura e estrutura do projeto.**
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
pnpm install              # gera o pnpm-lock.yaml: faça commit dele
cp .env.example .env
pnpm infra:up             # PostgreSQL, Redis e MinIO locais
pnpm --filter @blindar/db generate
pnpm format               # padroniza a formatação antes do primeiro commit
pnpm dev                  # web em :3000, API em :4000, worker
```

Depois de subir:

- Site: http://localhost:3000
- Saúde da API (pelo proxy do site): http://localhost:3000/api/health
- Documentação da API (somente fora de produção): http://localhost:4000/api/docs

## Portal do cliente

Telas em `apps/web/src/app/(portal)/portal` e `apps/web/src/app/(auth)`:
início, solicitar orçamento (formulário em etapas por categoria), orçamentos com
aprovação ou recusa, projetos, atendimento, minha conta, entrar, criar conta e
recuperar senha. Os formulários de cada categoria ficam em `packages/quote-rules`
e a mesma validação será usada pela API.

Enquanto o login e a API do portal não existem, `PORTAL_DEMO=true` no `.env` mostra
dados de demonstração, sempre com aviso na tela. Em produção esse modo é ignorado.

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
