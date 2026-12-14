# BLINDAR OS

Sistema de gestão, orçamentos e relacionamento com clientes da **Blindar Vidros**.

Estado atual: **Etapa 4 — Portal do cliente funcionando com o banco.**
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

Telas em `apps/web/src/app/(portal)/portal` e `apps/web/src/app/(auth)`; rotas da API em
`apps/api/src/modules/portal`.

- **Solicitar orçamento:** formulário em etapas por categoria (`packages/quote-rules`), validado
  de novo na API. Medidas são gravadas em milímetros e marcadas como preliminares.
- **Fotos e documentos:** até 10 arquivos de 10 MB (JPG, PNG, WEBP, HEIC ou PDF). O tipo é
  conferido pelo conteúdo, não pelo nome. Ficam numa pasta privada (`.storage/` no ambiente
  local) e só o dono baixa, pela API.
- **Orçamentos:** lista, detalhe com linha do tempo e aprovação ou recusa da versão emitida,
  uma única vez, com IP, navegador e hash do documento aceito. A aprovação cria o projeto.
- **Atendimento e LGPD:** pedidos de atendimento e de cópia ou exclusão de dados.
- **Isolamento:** toda consulta filtra pelo cliente da sessão; custos, margens e fornecedores
  nunca são selecionados nas rotas do portal (testado em `apps/api/test/portal.e2e-spec.ts`).

Com `PORTAL_DEMO=true` no `.env`, o portal abre sem login e com dados de demonstração,
sempre com aviso na tela. Em produção esse modo é ignorado.

## Painel: solicitações

- `/admin/solicitacoes`: caixa de entrada com os pedidos enviados no portal, filtros por fase
  (novas, em triagem, em orçamento, propostas, encerradas), busca por número, nome ou e-mail e
  filtro por categoria. O dashboard mostra a contagem de cada fase.
- `/admin/solicitacoes/[id]`: modelo com o desenho técnico, especificações (com destaque para
  "orientação técnica"), medidas, endereço, prazo, visita, observações, fotos, contato do cliente
  e histórico.
- Mudança de estado na triagem: análise técnica, aguardando informações, aguardando medição,
  composição de custos ou cancelado. Pedir informação ou cancelar exige uma mensagem, que vai
  ao cliente por e-mail e aparece no portal. A API recusa se outra pessoa mudou o estado antes.
- Quem vê: perfis com `quoteRequest.read` (admin, comercial, orçamentista, técnico). Quem muda o
  estado: `quoteRequest.manage` (admin e comercial). Visualizações, downloads e mudanças ficam
  na auditoria.

### Separação entre painel e portal

Cada conta pertence a uma área só. Com qualquer perfil interno, a conta é da equipe: entra
apenas em `/admin` e não recebe a permissão `portal.access`, mesmo que o banco tenha um
vínculo errado. Sem perfil interno, a conta é de cliente: entra apenas em `/portal` e só tem as
permissões do portal. A regra vale no middleware do site e, principalmente, na API.

Depois de atualizar o código, rode `pnpm --filter @blindar/db seed` para gravar a matriz de
permissões atual (o administrador perde `portal.access`).

## Versão de demonstração na Vercel

Enquanto a API e o banco não estão publicados, o site pode ir para a Vercel em modo de
demonstração: o portal do cliente abre com dados de exemplo (com aviso na tela) e o painel da
equipe mostra que depende da API. O site não aparece em buscadores nesse modo.

- Root Directory: `apps/web` (o `apps/web/vercel.json` já define instalação e build do monorepo).
- Node.js: 22.x.
- Variáveis: `PORTAL_DEMO=true`, `DEMO_PUBLICO=true`, `ENABLE_EXPERIMENTAL_COREPACK=1`.
- Quando a API for publicada: remover `PORTAL_DEMO` e `DEMO_PUBLICO` e definir `API_INTERNAL_URL`.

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
