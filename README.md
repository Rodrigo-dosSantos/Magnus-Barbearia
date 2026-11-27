# Magnus Barbearia

Sistema de agendamento da Magnus Barbearia, em Caxias do Sul-RS.

- Landing page com serviços e preços vindos do banco, plano mensal, Instagram,
  endereço e mapa.
- Reserva pública sem conta: o cliente escolhe serviço, barbeiro, data e hora e
  é levado ao WhatsApp do barbeiro com a mensagem pronta.
- Painel multi-barbeiro: confirmação, agenda do dia/semana, encaixe manual,
  bloqueios, serviços, barbeiros, clientes, planos e cotas.
- Sem pagamento online e sem API de WhatsApp. A confirmação é humana, na
  conversa; o painel é a fonte da verdade da agenda.

Stack: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4,
Postgres + Drizzle ORM, Auth.js (e-mail e senha), Vitest e Playwright.
Deploy: Vercel + Neon.

O plano de implementação está em `plan/magnus-barbearia-plano.md`.

## Requisitos

- Node 22 ou superior e npm
- Docker (para o Postgres local) ou uma URL de Postgres
- Navegadores do Playwright para os testes de ponta a ponta

## Rodando localmente

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Abra `http://localhost:3000`. O seed cria o dono, o barbeiro Gabriel, as
configurações e o funcionamento padrão (terça a sábado, 09:00–12:00 e
13:00–19:00). Nenhum serviço é criado: cadastre o primeiro em `/admin/servicos`
para liberar o agendamento público. Rodar o seed de novo atualiza apenas os
dados públicos — a senha do dono existente é preservada; use
`scripts/reset-password.ts` para trocá-la.

Credenciais do seed local (definidas em `.env`):

- `OWNER_EMAIL` / `OWNER_PASSWORD` — use os valores do seu `.env`.
- O painel fica em `/admin`; o login em `/login`.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Postgres da aplicação (Neon em produção). |
| `TEST_DATABASE_URL` | Postgres usado por `tests/db`. Pode ser o mesmo banco local. |
| `AUTH_SECRET` | Segredo do Auth.js (32 bytes aleatórios). |
| `AUTH_TRUST_HOST` | `true` na Vercel. |
| `NEXT_PUBLIC_SITE_URL` | URL pública, usada em metadados, sitemap e robots. |
| `OWNER_EMAIL` / `OWNER_PASSWORD` | Dono criado pelo `db:seed`. Troque a senha depois. |
| `CRON_SECRET` | Bearer exigido por `/api/cron/expire`. |

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento. |
| `npm run build` / `npm start` | Build e servidor de produção. |
| `npm run typecheck` | TypeScript sem emissão. |
| `npm run lint` | ESLint. |
| `npm test` | Todos os testes Vitest (unidade + banco). |
| `npm run test:unit` | Somente testes puros. |
| `npm run test:db` | Testes de integração com Postgres. |
| `npm run e2e` | Playwright; sobe `npm start` automaticamente. |
| `npm run db:generate` | Gera migração a partir do schema. |
| `npm run db:migrate` | Aplica migrações no `DATABASE_URL`. |
| `npm run db:seed` | Cria/atualiza dono, barbeiro, configurações e funcionamento. |
| `npx tsx scripts/seed-e2e.ts` | Garante um serviço ativo para os testes E2E. |
| `npx tsx scripts/reset-password.ts <email> <nova-senha>` | Redefine a senha e força troca no próximo acesso. |

Antes dos testes E2E: `npx playwright install chromium`.

## Regras de agenda

- Grade de 30 minutos, duração por serviço, horizonte de 30 dias e antecedência
  mínima de 60 minutos (configuráveis em `/admin/config`).
- A reserva nasce pendente e expira em 24 horas. O horário é bloqueado na hora;
  uma exclusion constraint no Postgres impede duas reservas sobrepostas para o
  mesmo barbeiro.
- O barbeiro confirma, recusa, conclui ou marca falta no painel. Bloqueios
  (almoço, folga, médico) removem horários da agenda pública.
- Planos mensais: cota por ciclo (padrão 4), serviços cobertos e custo em usos
  por serviço. A confirmação consome; cancelar antes de concluir devolve;
  no-show consome. Pendentes cobertos contam provisoriamente na cota.

## Cron

`vercel.json` agenda `GET /api/cron/expire` diariamente às 03:00, exigindo
`Authorization: Bearer $CRON_SECRET`. A rota expira pendentes vencidos. Como o
plano Hobby da Vercel permite apenas cron diário, a criação de reserva também
faz a varredura dos pendentes do barbeiro dentro da transação — o intervalo
entre execuções não trava horários vencidos.

## Deploy

1. Crie um projeto no Neon e copie a connection string (pooled).
2. Na Vercel, importe o repositório e configure:
   `DATABASE_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`,
   `NEXT_PUBLIC_SITE_URL=https://magnus-barbearia-rs.vercel.app`,
   `CRON_SECRET`. `OWNER_*` só é necessário na hora do seed.
3. Rode as migrações apontando para o banco de produção:
   `DATABASE_URL="..." npm run db:migrate`.
4. Rode o seed uma vez:
   `DATABASE_URL="..." OWNER_EMAIL="..." OWNER_PASSWORD="..." npm run db:seed`.
5. Faça o deploy e valide o smoke test: login do dono, cadastro de um serviço,
   uma reserva pública e a confirmação no painel.
6. Para domínio próprio, aponte o DNS na Vercel e atualize
   `NEXT_PUBLIC_SITE_URL`.
7. O deploy de produção fica em `magnus-barbearia-kappa.vercel.app`. O alias
   curto `magnus-barbearia-rs.vercel.app` precisa ser reapontado após cada
   deploy:
   `npx vercel alias set https://magnus-barbearia-kappa.vercel.app magnus-barbearia-rs.vercel.app`.

## Operação

- **Esqueceu a senha:** use `npx tsx scripts/reset-password.ts <email> <nova-senha>`;
  o próximo login obriga a troca. Reexecutar `db:seed` não redefine a senha.
- **Backup:** o Neon mantém janela de restauração; para um dump lógico semanal,
  rode `pg_dump "$DATABASE_URL" --format=custom --file=magnus-$(date +%F).dump`
  e guarde o arquivo fora do repositório.
- **Fotos:** as imagens em `public/images` são de banco (ver `CREDITS.md`).
  Substitua pelos arquivos reais da Magnus mantendo os mesmos nomes ou ajuste
  `components/site/gallery.tsx` e `hero.tsx`.
- **Instagram/endereço/WhatsApp:** editáveis em `/admin/config`.
- **Rate limits:** login (5/15 min por IP+e-mail), reserva pública (10/h por IP e
  6/h por telefone), além da deduplicação de 10 minutos.

## Segurança e limites

- Sessões JWT httpOnly de 8 horas; senhas com bcrypt; barbeiro acessa apenas a
  própria agenda; áreas do dono são protegidas no servidor.
- Nenhum dado de cartão ou pagamento passa pelo sistema.
- Sem lembretes automáticos e sem aviso automático de cancelamento: esses
  fluxos dependem da conversa no WhatsApp (fase 2 exigiria API oficial).
- Single-tenant: o sistema atende a Magnus; outras barbearias exigiriam um
  projeto separado.
