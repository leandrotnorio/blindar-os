# ADR 0001 — Arquitetura base do BLINDAR OS

- Data: 2026-12-14
- Estado: aceita

## Decisão

1. Repositório próprio, separado do site institucional `blindarvidros`.
2. Monorepo com pnpm workspaces e Turborepo:
   - `apps/web` — Next.js (App Router): portal do cliente e painel administrativo.
   - `apps/api` — NestJS: toda regra de negócio, cálculo e autorização.
   - `apps/worker` — BullMQ: PDF, e-mails e notificações fora da requisição.
   - `packages/contracts` — tipos, perfis, permissões e schemas Zod compartilhados.
   - `packages/db` — schema Prisma e migrations (PostgreSQL).
   - `packages/ui-tokens` — cores e tipografia da identidade visual.
3. O navegador fala só com o domínio do frontend; o Next.js repassa `/api/*` para a API.
   Cookies de sessão ficam first-party e o CORS da API aceita apenas a origem oficial.
4. Autorização negada por padrão: toda rota da API precisa declarar `@Public()` ou
   `@RequirePermissions(...)`. Esquecer a declaração resulta em 403.

## Motivos

- Separar web e API mantém o cálculo de preço e os dados internos fora do navegador.
- O worker isola tarefas pesadas (Chromium para PDF) do tempo de resposta da API.
- A regra "nega por padrão" transforma esquecimento em erro visível, não em vazamento.

## Consequências

- A API e o worker precisam de hospedagem com processo contínuo (não serverless).
- Mudanças em `packages/contracts` exigem rebuild antes de rodar web e API (o Turborepo cuida disso).
