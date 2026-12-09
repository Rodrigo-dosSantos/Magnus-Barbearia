# Magnus Barbearia — Plano de Implementação

> **Para agentes:** sub-skill obrigatória: `executing-plans` (execução nativa escolhida em 27/11/2026). Passos em checkbox para rastreio.

**Objetivo:** entregar o sistema de agendamento real da Magnus em `https://magnus-barbearia-rs.vercel.app` (produção desde 05/12/2026), com reserva pública, entrega no WhatsApp e admin multi-barbeiro.

**Arquitetura:** monólito Next.js 15 (App Router) com Postgres/Neon, domínio de agenda em funções puras testadas, escrita de reserva transacional e constraint de exclusão no banco como garantia final contra dupla reserva.

**Stack:** Next.js 15, React 19, TypeScript estrito, Tailwind CSS 4, Radix/shadcn, Drizzle ORM, `postgres` (postgres.js), Auth.js 5 (Credentials), Zod, date-fns/date-fns-tz, Vitest, Playwright, Neon, Vercel.

**Spec:** desenho aprovado em 27/11/2026. Não existe arquivo de spec no repositório; o resumo aprovado está na seção **Especificação aprovada** abaixo e é vinculante.

---

## Especificação aprovada (resumo vinculante)

**Produto:** agenda real da Magnus Barbearia (Caxias do Sul-RS, dono Gabriel Nunes). Hoje 1 barbeiro; modelo pronto para vários. Cliente reserva sem conta; barbeiro confirma a conversa no WhatsApp e depois confirma no painel. Sem pagamento no sistema. Sem API de WhatsApp: link `api.whatsapp.com/send` com mensagem pré-preenchida.

**Papéis:** `OWNER` vê tudo e cadastra barbeiros/serviços/planos/config; `BARBER` vê apenas a própria agenda. Cliente não tem conta.

**Regras de agenda:** funcionamento definido pelo dono (várias janelas por dia, permitindo almoço); grade de 30 min; duração por serviço; horizonte de 30 dias; antecedência mínima de 60 min; pendente expira em 24 h; bloqueios por barbeiro; agendamento manual pelo admin.

**Planos:** assinatura de 30 dias, cota padrão 4, serviços cobertos configuráveis, custo em usos por serviço (padrão 1); consumo na confirmação; cancelamento antes de concluir devolve; no-show consome; renovação cria novo ciclo.

**WhatsApp:** reserva `PENDING` no site → página de confirmação com botão verde → conversa do barbeiro com código, serviço, data/hora, nome, telefone e plano.

**Visual (atualizado em 08/12/2026 — retheme reverso):** sistema baseado na nova distribuição de peso da paleta: dourado `#AE7C3B` (50%), bronze `#5E492B` (26%), bronze-claro `#654421` (13%), preto `#000000` (3%), preto-quente `#040200` (8%). Superfície dominante agora em `gold`, contrastes ajustados. CTA e elementos de destaque adaptados. Títulos Cinzel, UI Inter. Texto sobre dourado ajustado para garantir AA de contraste.

**Fora de escopo:** pagamento, lembretes automáticos, app nativo, login de cliente, fidelidade, estoque, multi-tenant.

---

## Restrições globais

- Fuso `America/Sao_Paulo`; todos os instantes persistidos em `timestamptz`.
- Grade 30 min; horizonte 30 dias; antecedência 60 min; expiração de pendente 24 h — valores vivos em `settings`, com esses padrões.
- Sem pagamento, sem API oficial/não oficial de WhatsApp, sem envio de e-mail, sem login de cliente, single-tenant.
- Paleta exata conforme "Paleta de cores.md" (sistema escuro); texto branco sobre verde proibido (contraste 2:1 — não se aplica ao novo sistema, mas mantido como guarda).
- Node 22, pnpm, TypeScript `strict`, nenhuma dependência paga.
- Toda mutação valida no servidor com Zod; nenhum horário enviado pelo cliente é confiado.
- Toda action retorna `ActionResult<T>`; nenhuma exceção crua chega à UI.
- Nenhum dado comercial inventado na landing: preços e serviços vêm do banco; sem depoimentos ou números fabricados.
- Segredos só em variáveis de ambiente; nunca no repositório.

## Foco de revisão

1. **Corrida de reserva:** dois clientes submetem o mesmo horário simultaneamente → exatamente um vence, o outro recebe `SLOT_TAKEN`. *Teste em T6.*
2. **Horário obsoleto:** cliente envia horário já bloqueado, expirado, fora do expediente ou com menos de 1 h → recusa sem criar linha. *Teste em T6.*
3. **Expiração real:** pendente com mais de 24 h libera o horário e pode ser re-reservado; contagem no admin coerente. *Testes em T6 e T8.*
4. **Cota do mensalista:** 4 usos consumidos, contando pendentes cobertos, barram o quinto; cancelamento devolve; no-show não. *Testes em T10.*
5. **Mensagem do WhatsApp:** acentos, quebras de linha e caracteres especiais sobrevivem ao `encodeURIComponent`; telefone só com dígitos; horário local correto. *Teste em T7.*

---

## Estrutura de arquivos

```
app/
  layout.tsx  globals.css
  (site)/page.tsx
  (site)/agendar/page.tsx
  (site)/agendar/confirmacao/[token]/page.tsx
  (auth)/login/page.tsx
  (admin)/admin/layout.tsx
  (admin)/admin/page.tsx
  (admin)/admin/agenda/page.tsx
  (admin)/admin/agendamentos/page.tsx
  (admin)/admin/clientes/page.tsx
  (admin)/admin/clientes/[id]/page.tsx
  (admin)/admin/servicos/page.tsx
  (admin)/admin/barbeiros/page.tsx
  (admin)/admin/planos/page.tsx
  (admin)/admin/config/page.tsx
  (admin)/admin/conta/page.tsx
  api/auth/[...nextauth]/route.ts
  api/cron/expire/route.ts
components/
  ui/            # Button, Input, Card, Badge, Dialog, Select, Table
  site/          # landing
  admin/         # agenda, formulários
db/
  schema.ts  index.ts
lib/
  auth.ts  authz.ts  password.ts  settings.ts  phone.ts  whatsapp.ts
  action-result.ts  color.ts  rate-limit.ts  plans.ts  utils.ts
  scheduling/{types,slots,transitions}.ts
  validation/{booking,settings,catalog,appointment}.ts
  queries/{availability,agenda,public-content}.ts
  actions/{booking,appointments,catalog,subscriptions,settings}.ts
  booking/expire.ts
drizzle/
scripts/{migrate,seed}.ts
tests/{unit,db,theme}/
e2e/
public/{brand,images}/
```

Regra de convivência: nada em `components/` fala com o banco; páginas server chamam `lib/queries`/`lib/actions`; `lib/scheduling` é puro (sem I/O).

---

### Task 1: Fundação, tema e componentes base

**Fase:** 1. **Entrega:** app Next sobe com tema exato, componentes primitivos e shells das três áreas.

**Arquivos:**
- Criar: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `app/globals.css`, `app/layout.tsx`, `lib/utils.ts`, `lib/color.ts`, `lib/action-result.ts`, `components/ui/{button,input,card,badge}.tsx`, `public/brand/monogram.svg`, `app/(site)/page.tsx`, `app/(auth)/login/page.tsx`, `app/(admin)/admin/page.tsx`, `.gitignore`, `.env.example`, `README.md`.

**Interfaces:**
- `cn(...inputs: ClassValue[]): string`
- `contrastRatio(hexA: string, hexB: string): number`
- `type ActionResult<T> = { ok: true; data: T } | { ok: false; code: string; message: string }`
- Componentes: `Button({ variant: 'primary'|'secondary'|'ghost'|'danger', size: 'sm'|'md'|'lg' })`, `Input`, `Card`, `Badge({ tone: 'gold'|'green'|'navy'|'neutral' })`.

**Passos:**

- [ ] **1.1** `git init` e criar `package.json` com scripts `dev`, `build`, `lint`, `typecheck`, `test`, `test:unit`, `test:db`, `e2e`, `db:generate`, `db:migrate`, `db:seed`. Dependências exatas: `next@15`, `react@19`, `react-dom@19`, `tailwindcss@4`, `@tailwindcss/postcss`, `drizzle-orm`, `postgres`, `next-auth@5`, `bcryptjs`, `zod`, `date-fns`, `date-fns-tz`, `clsx`, `tailwind-merge`, `lucide-react`, `tsx`, `dotenv`; dev: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/bcryptjs`, `vitest`, `drizzle-kit`, `eslint`, `eslint-config-next`, `@playwright/test`, `@axe-core/playwright`.
- [ ] **1.2** Criar `app/globals.css` com tokens exatos (retheme 08/12/2026): `--gold:#AE7C3B` (50%), `--bronze-700:#5E492B` (26%), `--bronze-600:#654421` (13%), `--ink-950:#000000` (3%), `--ink-900:#040200` (8%); rampa de texto `--parchment-50:#F8F2E6`, `--parchment-100:#ECE0CC`, `--parchment-300:#D3C1A0`, `--parchment-400:#A8967A`, `--parchment-600:#7B6B56`; perigo `--danger:#E08A6B`; utilitários `bg-gold-gradient`, `bg-ink-gradient`, `text-balance`; `ring-offset-color: var(--ink-950)` forçado. Fontes via `next/font/google`: Cinzel (títulos) e Inter (UI), expostas como `--font-display` e `--font-sans`. `color-scheme: dark` no `:root`.
- [ ] **1.3** Criar `lib/color.ts` com `contrastRatio` (WCAG) e `tests/theme/contrast.test.ts`:

```ts
it('dourado sobre as superficies escuras passa AA', () => {
  expect(contrastRatio('#AE7C3B', '#000000')).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio('#AE7C3B', '#040200')).toBeGreaterThanOrEqual(4.5)
})
it('texto escuro sobre o dourado passa AA (CTA)', () => {
  expect(contrastRatio('#000000', '#AE7C3B')).toBeGreaterThanOrEqual(4.5)
})
it('texto claro sobre o dourado reprova — CTA precisa de texto escuro', () => {
  expect(contrastRatio('#ECE0CC', '#AE7C3B')).toBeLessThan(4.5)
})
it('rampa de texto passa AA sobre o preto', () => {
  expect(contrastRatio('#ECE0CC', '#000000')).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio('#A8967A', '#000000')).toBeGreaterThanOrEqual(4.5)
})
it('estado de erro passa AA sobre o preto', () => {
  expect(contrastRatio('#E08A6B', '#000000')).toBeGreaterThanOrEqual(4.5)
})
it('marrons sao linha e fundo, nao texto', () => {
  expect(contrastRatio('#5E492B', '#000000')).toBeLessThan(4.5)
  expect(contrastRatio('#654421', '#000000')).toBeLessThan(4.5)
})
```

- [ ] **1.4** Rodar `pnpm vitest run tests/theme` e ver falhar por módulo ausente; implementar `lib/color.ts` até passar.
- [ ] **1.5** Criar componentes base com foco visível (`focus-visible:ring-2 ring-gold-500`), alvo mínimo 44 px e `aria-invalid` no `Input`. Criar monograma SVG (M estilizado + coroa) em dourado, fundo transparente.
- [ ] **1.6** Criar layouts: `(site)` claro/creme, `(auth)` marinho centralizado, `(admin)` marinho na lateral e creme no conteúdo. Páginas placeholder que compilam.
- [ ] **1.7** Rodar `pnpm typecheck && pnpm lint && pnpm build` e `pnpm test:unit`. Commitar: `chore: scaffold next app with brand theme`.

**Pronto quando:** build limpo, contraste testado, três shells navegáveis.

---

### Task 2: Banco, schema e integridade de agenda

**Fase:** 1. **Entrega:** schema completo aplicado e constraint que impede sobreposição.

**Arquivos:**
- Criar: `db/schema.ts`, `db/index.ts`, `drizzle.config.ts`, `drizzle/` (gerado + migração custom), `scripts/migrate.ts`, `docker-compose.yml`, `tests/db/constraints.test.ts`, `vitest.config.ts`.
- Modificar: `.env.example`, `package.json`.

**Interfaces:**
- Exporta tabelas: `users`, `barbers`, `services`, `plans`, `planServices`, `clients`, `subscriptions`, `appointments`, `timeBlocks`, `businessHours`, `settings`, `rateLimits`.
- Tipos: `Role = 'OWNER'|'BARBER'`, `AppointmentStatus = 'PENDING'|'CONFIRMED'|'CANCELED'|'COMPLETED'|'NO_SHOW'|'EXPIRED'`, `BookingSource = 'PUBLIC'|'ADMIN'`, `ServiceKind = 'INDIVIDUAL'|'COMBO'`.
- `db` (cliente Drizzle) usado por queries/actions.

**Modelo mínimo (colunas obrigatórias):**
- `users`: id uuid pk, name, email unique, passwordHash, role, barberId nullable unique → barbers, mustChangePassword bool, createdAt.
- `barbers`: id, name, slug unique, whatsappE164, bio nullable, photoUrl nullable, active bool default true, displayOrder int.
- `services`: id, name, description nullable, priceCents int ≥ 0, durationMin int > 0, kind, planUsageCost int default 1, active, displayOrder.
- `plans`: id, name, description, priceCents, quota int default 4, cycleDays int default 30, active.
- `planServices`: planId + serviceId pk composta.
- `clients`: id, name, phoneE164 unique, notes nullable, createdAt, updatedAt.
- `subscriptions`: id, clientId, planId, cycleStart, cycleEnd, quotaTotal, usedCount default 0, status `ACTIVE|ENDED|CANCELED`, renewedFromId nullable → subscriptions, createdAt.
- `appointments`: id, clientId, barberId, serviceId, startsAt, endsAt, status, source, subscriptionId nullable, coveredByPlan bool default false, planConsumedAt nullable, planUsageCost int default 1, token unique, notes nullable, createdAt, confirmedAt, canceledAt, canceledBy nullable, expiresAt nullable.
- `timeBlocks`: id, barberId, startsAt, endsAt, reason, createdByUserId.
- `businessHours`: id, weekday int 0–6, opensAt time, closesAt time, active.
- `settings`: id int pk default 1, timezone, horizonDays, minLeadMinutes, slotGridMinutes, pendingExpiryHours, shopWhatsappE164, instagramUrl, addressLine, mapsUrl, updatedAt.
- `rateLimits`: key text pk, windowStart, count int.

**Passos:**

- [ ] **2.1** Subir Postgres local (`docker-compose.yml`, imagem `postgres:16`, porta 5433) e criar `.env.example` com `DATABASE_URL`, `TEST_DATABASE_URL`, `AUTH_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`.
- [ ] **2.2** Escrever `tests/db/constraints.test.ts` (falha primeiro porque as tabelas não existem):

```ts
it('recusa dois CONFIRMED sobrepostos no mesmo barbeiro', async () => {
  await seedBarberAndService()
  await insertAppointment({ startsAt: '2026-12-01T13:00:00Z', endsAt: '2026-12-01T14:00:00Z', status: 'CONFIRMED' })
  await expect(
    insertAppointment({ startsAt: '2026-12-01T13:30:00Z', endsAt: '2026-12-01T14:30:00Z', status: 'CONFIRMED' }),
  ).rejects.toMatchObject({ code: '23P01' })
})
it('permite o mesmo horário em barbeiros diferentes', async () => { /* ... */ })
it('exige telefone único de cliente', async () => { /* ... */ })
```

- [ ] **2.3** Rodar `pnpm test:db` e confirmar falha por tabela ausente.
- [ ] **2.4** Escrever `db/schema.ts` com enums, FKs (`on delete restrict`), índices `appointments(barber_id, starts_at)`, `appointments(status, expires_at)`, `time_blocks(barber_id, starts_at)` e `db/index.ts` com `postgres(url, { prepare: false, max: 1 })`.
- [ ] **2.5** Gerar migração (`pnpm db:generate`) e adicionar migração custom `drizzle/0001_no_overlap.sql`:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE appointments ADD CONSTRAINT appointments_no_overlap
EXCLUDE USING gist (
  barber_id WITH =,
  tstzrange(starts_at, ends_at, '[)') WITH &&
) WHERE (status IN ('PENDING', 'CONFIRMED'));
```

- [ ] **2.6** Criar `scripts/migrate.ts` (drizzle migrator, roda contra `DATABASE_URL`) e rodar `pnpm db:migrate` no banco de teste.
- [ ] **2.7** Rodar `pnpm test:db`; as três asserções passam. Commitar: `feat(db): schema and no-overlap constraint`.

**Pronto quando:** migração do zero funciona, constraint ativa, testes de integração verdes.

---

### Task 3: Autenticação, papéis e rate limit

**Fase:** 1. **Entrega:** login e-mail/senha, sessão, guardas por papel e criação do dono.

**Arquivos:**
- Criar: `lib/auth.ts`, `lib/password.ts`, `lib/authz.ts`, `lib/rate-limit.ts`, `app/api/auth/[...nextauth]/route.ts`, `app/(auth)/login/page.tsx`, `app/(auth)/login/actions.ts`, `app/(admin)/admin/layout.tsx`, `app/(admin)/admin/conta/page.tsx`, `scripts/seed.ts`, `scripts/reset-password.ts`, `tests/unit/authz.test.ts`, `tests/db/rate-limit.test.ts`.

**Interfaces:**
- `auth(): Promise<Session | null>`, `signIn`, `signOut`, `handlers`.
- `requireUser(): Promise<SessionUser>`; `requireOwner(): Promise<SessionUser>`; `requireBarberScope(barberId: string): Promise<SessionUser>`.
- `hashPassword(plain: string): Promise<string>`; `verifyPassword(plain: string, hash: string): Promise<boolean>`.
- `checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>` (true = permitido).
- `seedOwner()` idempotente, lê `OWNER_EMAIL`/`OWNER_PASSWORD`.

**Passos:**

- [ ] **3.1** Testes de unidade falhando: barbeiro em `requireOwner` lança `ForbiddenError`; `requireBarberScope` aceita o próprio `barberId` e recusa outro; dono passa em ambos.
- [ ] **3.2** Implementar `lib/authz.ts` com erro tipado e `lib/password.ts` (bcrypt custo 12); rodar e ver passar.
- [ ] **3.3** Teste de integração do rate limit: 5 tentativas em 15 min permitem 5 e bloqueiam a 6ª; janela expira. Implementar `checkRateLimit` com upsert atômico em `rate_limits`.
- [ ] **3.4** Configurar Auth.js Credentials com sessão JWT (8 h), cookie `httpOnly`, `sameSite=lax`, `secure` em produção, `AUTH_TRUST_HOST` para Vercel; `authorize` usa `verifyPassword` e recusa usuário inativo.
- [ ] **3.5** Criar `login` com campos acessíveis, mensagem genérica de erro, rate limit por `login:${ip}:${email}` (5/15 min) e redirecionamento por papel (`OWNER → /admin`, `BARBER → /admin/agenda`). Se `mustChangePassword`, redirecionar para `/admin/conta`.
- [ ] **3.6** Guardar `(admin)/layout.tsx` com `requireUser()`; criar `/admin/conta` com troca de senha (atual + nova, mínimo 10 caracteres, confirmação) que limpa `mustChangePassword`.
- [ ] **3.7** Rodar migração, `pnpm db:seed` e validar login manual. Commitar: `feat(auth): credentials login with roles and rate limit`.

**Pronto quando:** dono entra e vê o painel; barbeiro só a própria agenda; login bloqueia após 5 falhas.

---

### Task 4: Configuração, funcionamento e onboarding

**Fase:** 1. **Entrega:** dono configura funcionamento e regras; sistema sabe se está pronto para reservar.

**Arquivos:**
- Criar: `lib/settings.ts`, `lib/validation/settings.ts`, `lib/actions/settings.ts`, `app/(admin)/admin/config/page.tsx`, `components/admin/settings-form.tsx`, `tests/unit/settings.test.ts`, `tests/db/settings.test.ts`.
- Modificar: `scripts/seed.ts`.

**Interfaces:**
- `getSettings(): Promise<Settings>`; `updateSettings(input: SettingsInput): Promise<ActionResult<Settings>>`.
- `getBusinessHours(): Promise<BusinessHour[]>`; `replaceBusinessHours(windows: WindowInput[]): Promise<ActionResult<BusinessHour[]>>`.
- `hasBookableServices(): Promise<boolean>`.
- `Settings` = `{ timezone, horizonDays, minLeadMinutes, slotGridMinutes, pendingExpiryHours, shopWhatsappE164, instagramUrl, addressLine, mapsUrl }`.

**Passos:**

- [ ] **4.1** Testes falhando: rejeita `horizonDays < 1` ou `> 90`, `minLeadMinutes < 0`, `slotGridMinutes ∉ {15,30,60}`, `pendingExpiryHours < 1`, WhatsApp inválido; aceita os padrões 30/60/30/24.
- [ ] **4.2** Implementar `lib/validation/settings.ts` (Zod) e `getSettings` com fallback para padrões; testes passam.
- [ ] **4.3** Teste de integração de janelas: rejeita `closesAt <= opensAt`, sobreposição no mesmo dia, janela vazia; aceita duas janelas no mesmo dia (09:00–12:00 e 13:00–19:00); substituição apaga e recria em transação.
- [ ] **4.4** Implementar `replaceBusinessHours` e a action com `requireOwner()`; revalidar tags afetadas.
- [ ] **4.5** Seed idempotente: settings padrão, funcionamento ter–sáb 09:00–12:00 e 13:00–19:00, barbeiro "Gabriel Nunes" com o WhatsApp `+5554991571521` vinculado ao dono, nenhum serviço. `hasBookableServices` falso até cadastro.
- [ ] **4.6** Tela de configuração: regras, WhatsApp da loja, Instagram, endereço, mapa e editor de janelas por dia (adicionar/remover), com aviso de onboarding quando não houver serviços.
- [ ] **4.7** Rodar testes e commitar: `feat(admin): settings and business hours`.

**Pronto quando:** salvar horários altera o que a agenda pública oferecerá (verificado em T5/T6).

---

### Task 5: Motor de horários e telefone (domínio puro)

**Fase:** 1. **Entrega:** disponibilidade calculável e testada sem banco.

**Arquivos:**
- Criar: `lib/scheduling/types.ts`, `lib/scheduling/slots.ts`, `lib/phone.ts`, `tests/unit/slots.test.ts`, `tests/unit/phone.test.ts`.

**Interfaces:**
- `type Slot = { start: string; end: string }` (ISO com offset).
- `type Window = { weekday: number; opensAt: string; closesAt: string }` (`HH:mm`).
- `type Busy = { start: Date; end: Date }`.
- `type RuleSettings = { timezone: string; slotGridMinutes: number; minLeadMinutes: number; horizonDays: number }`.
- `getAvailableSlots(input: { windows: Window[]; busy: Busy[]; serviceDurationMin: number; date: string; now: Date; settings: RuleSettings }): Slot[]`
- `overlaps(a: { start: Date; end: Date }, b: { start: Date; end: Date }): boolean` → `a.start < b.end && a.end > b.start`.
- `normalizePhoneBR(raw: string): string | null` → `+55DDD9XXXXXXXX`; `formatPhoneBR(e164: string): string` → `(54) 99999-9999`; `maskPhone(e164: string): string` → `(54) 9****-9999`.

**Passos:**

- [ ] **5.1** Escrever `tests/unit/phone.test.ts` cobrindo: `54999157152`, `(54) 99915-7152`, `+55 54 99915-7152`, `05554999157152`, curto demais, DDD inválido (`00`), fixo sem 9 (rejeitar). Rodar e ver falhar.
- [ ] **5.2** Implementar `lib/phone.ts` até passar.
- [ ] **5.3** Escrever `tests/unit/slots.test.ts` com os casos: grade 30; serviço 45 com janela 09:00–12:00 (último início 11:00); almoço 12:00–13:00; bloqueio 10:00–10:30; antecedência 60 min (`now` 11:00Z = 08:00 local → primeiro 09:00); data além de 30 dias → vazio; data passada → vazio; agendamento adjacente (09:00–10:00) libera 10:00; duração maior que a janela → vazio; fuso do servidor indiferente.
- [ ] **5.4** Implementar `getAvailableSlots` com `date-fns-tz` (`fromZonedTime`/`toZonedTime`), gerando inícios de `opensAt` em passos de `slotGridMinutes` enquanto `start + duration <= closesAt`, filtrando lead, horizonte e `overlaps`. Rodar `pnpm test:unit` e ver passar.
- [ ] **5.5** Commitar: `feat(scheduling): pure slot engine and phone normalization`.

**Pronto quando:** todos os casos de tempo passam sem tocar em rede/banco.

---

### Task 6: Reserva pública e escrita transacional

**Fase:** 2. **Entrega:** wizard cria reserva pendente com proteção contra corrida e abuso.

**Arquivos:**
- Criar: `lib/queries/availability.ts`, `lib/actions/booking.ts`, `lib/booking/expire.ts`, `lib/validation/booking.ts`, `app/(site)/agendar/page.tsx`, `components/site/booking/*`, `tests/db/booking.test.ts`, `tests/unit/booking-validation.test.ts`.
- Modificar: `lib/rate-limit.ts` (já usado no login).

**Interfaces:**
- `getAvailabilityForDate(input: { barberId: string; serviceId: string; date: string }): Promise<ActionResult<Slot[]>>` — carrega janelas, agendamentos (`status='CONFIRMED' OR (status='PENDING' AND expires_at > now())`) e bloqueios.
- `expireStalePending(tx: Transaction, barberId: string, now: Date): Promise<number>`.
- `createPublicBooking(input: PublicBookingInput): Promise<ActionResult<{ id: string; token: string; startsAt: string; expiresAt: string }>>`.
- `PublicBookingInput` = `{ serviceId: string; barberId: string; startsAt: string; name: string; phone: string }`.
- Códigos de erro: `VALIDATION`, `SLOT_TAKEN`, `RATE_LIMITED`, `SERVICE_UNAVAILABLE`, `BARBER_UNAVAILABLE`, `NO_SERVICES`.

**Passos:**

- [ ] **6.1** Testes de integração falhando (banco limpo por teste): cria `PENDING` com `source='PUBLIC'`, `expiresAt = now + 24h`, token de 24 bytes; recusa serviço/barbeiro inativo; recusa horário fora da grade; recusa `startsAt` < now + 60 min.
- [ ] **6.2** Teste de corrida: `Promise.allSettled` de duas chamadas idênticas → uma `ok`, uma `SLOT_TAKEN`, e `count(*) = 1`. Implementar transação: `expireStalePending` → verificar sobreposição → inserir → capturar `23P01` e mapear.
- [ ] **6.3** Teste de idempotência: mesma pessoa/telefone/horário em até 10 min devolve a reserva existente em vez de erro. Implementar.
- [ ] **6.4** Teste de expiração: criar `PENDING` com `expires_at` no passado, manter a linha `PENDING`, chamar a criação no mesmo horário → falha; após `expireStalePending` → sucesso; `getAvailabilityForDate` ignora o pendente vencido. Implementar a varredura também no caminho de leitura.
- [ ] **6.5** Teste de rate limit: 10 reservas por IP por hora; 6ª reserva no mesmo telefone bloqueada. Implementar `booking:${ip}` e `booking:phone:${phoneE164}` usando `checkRateLimit`.
- [ ] **6.6** Implementar `getAvailabilityForDate` e a action com `requireUser` não aplicável (público), Zod, normalização de telefone e upsert de cliente por telefone **preservando o nome existente**.
- [ ] **6.7** Wizard mobile-first em 5 passos com estado local, busca de horários ao escolher data/barbeiro, resumo e envio; erros inline acessíveis; se `hasBookableServices()` for falso, mostrar "agenda em configuração" com link para o WhatsApp da loja.
- [ ] **6.8** Rodar `pnpm test:db`; commitar: `feat(booking): public pending booking with race protection`.

**Pronto quando:** reserva forjada é recusada, corrida produz uma única linha e o horário some da lista pública.

---

### Task 7: WhatsApp e página de confirmação

**Fase:** 2. **Entrega:** cliente cai na conversa do barbeiro com a mensagem completa.

**Arquivos:**
- Criar: `lib/whatsapp.ts`, `app/(site)/agendar/confirmacao/[token]/page.tsx`, `components/site/confirmation-countdown.tsx`, `tests/unit/whatsapp.test.ts`.

**Interfaces:**
- `buildBookingMessage(ctx: { code: string; serviceName: string; durationMin: number; startsAt: Date; timezone: string; barberName: string; clientName: string; phoneE164: string; plan?: { name: string; used: number; total: number } }): string`
- `buildWhatsAppUrl(phoneE164: string, text: string): string`
- `getAppointmentByToken(token: string): Promise<PublicAppointment | null>`

**Passos:**

- [ ] **7.1** Teste falhando com fixture de acentos e quebra de linha: `buildWhatsAppUrl('+5554991571521', 'Olá, João!\nCorte + Barba')` deve começar com `https://api.whatsapp.com/send?phone=5554991571521&text=` e, ao decodificar `text`, devolver exatamente a mensagem; nenhum `+` no parâmetro `phone`.
- [ ] **7.2** Implementar `lib/whatsapp.ts` com template fixo:

```text
Olá, {barbeiro}! Quero confirmar meu agendamento na Magnus.

Código: {código}
Serviço: {serviço} ({duração} min)
Data: {dia da semana}, {dd/MM/yyyy}
Horário: {HH:mm}
Cliente: {nome}
Telefone: {telefone formatado}
{linha do plano, se houver}

Aguardo sua confirmação.
```

- [ ] **7.3** Página `/agendar/confirmacao/[token]`: busca por token (404 se inválido), mostra resumo, status, telefone mascarado, contagem até expirar e botão verde `Enviar no WhatsApp`; se expirado, estado "expirado" com link para nova reserva. `robots: { index: false }`.
- [ ] **7.4** Testes de `getAppointmentByToken` (válido, inválido, expirado) e de mascaramento; rodar e commitar: `feat(booking): whatsapp handoff and confirmation page`.

**Pronto quando:** abrir o link no celular leva ao número certo com o texto completo.

---

### Task 8: Painel e agenda operacional

**Fase:** 3. **Entrega:** barbeiro opera o dia; dono vê todos; pendentes no topo.

**Arquivos:**
- Criar: `lib/scheduling/transitions.ts`, `lib/queries/agenda.ts`, `lib/actions/appointments.ts`, `lib/validation/appointment.ts`, `app/(admin)/admin/page.tsx`, `app/(admin)/admin/agenda/page.tsx`, `app/(admin)/admin/agendamentos/page.tsx`, `components/admin/agenda/*`, `tests/unit/transitions.test.ts`, `tests/db/appointments.test.ts`.

**Interfaces:**
- `assertTransition(from: AppointmentStatus, to: AppointmentStatus): void` — permitidas: `PENDING→CONFIRMED|CANCELED|EXPIRED`, `CONFIRMED→COMPLETED|NO_SHOW|CANCELED`; demais terminais.
- `getAgendaDay(date: string, barberId?: string): Promise<AgendaDay>`; `getAgendaWeek(date: string, barberId?: string): Promise<AgendaDay[]>`; `getPendingAppointments(): Promise<PendingAppointment[]>`.
- Actions: `confirmAppointment(id)`, `cancelAppointment(id, reason?)`, `completeAppointment(id)`, `markNoShow(id)`, `createManualAppointment(input)`, `createTimeBlock(input)` — todas `ActionResult`.
- `createManualAppointment` cria `status='CONFIRMED'`, `source='ADMIN'`.

**Passos:**

- [ ] **8.1** Teste de unidade da matriz de transições (todas as 36 combinações, com as permitidas explícitas). Implementar `assertTransition` e passar.
- [ ] **8.2** Testes de integração: confirmar pendente grava `confirmedAt`; recusar de `COMPLETED` falha; barbeiro A não altera agendamento de B (`ForbiddenError`); criar manual valida sobreposição e respeita `expireStalePending`.
- [ ] **8.3** Implementar as actions com `requireUser`, escopo (`requireBarberScope` quando `role='BARBER'`), transação e revalidação de `/admin` e `/admin/agenda`.
- [ ] **8.4** Testes de `createTimeBlock`: rejeita fim ≤ início e sobreposição com agendamento ativo; bloqueio some da disponibilidade pública (chamar `getAvailabilityForDate`).
- [ ] **8.5** Painel: pendentes no topo com "expira em Xh" (calculado no servidor + contagem no cliente), botões confirmar/recusar; agenda do dia em colunas por barbeiro (dono) ou coluna única (barbeiro); visão semanal em lista de 7 dias; agendamentos com busca e filtro por status.
- [ ] **8.6** Modais acessíveis de novo agendamento (cliente existente ou nome+telefone) e bloqueio; feedback por `ActionResult`.
- [ ] **8.7** Rodar testes e commitar: `feat(admin): agenda, transitions and manual booking`.

**Pronto quando:** confirmar/recusar reflete na agenda pública; bloqueio remove horários; barbeiro não vê agenda alheia.

---

### Task 9: Cadastros: serviços, barbeiros e clientes

**Fase:** 3. **Entrega:** dono mantém catálogo e equipe; clientes com histórico.

**Arquivos:**
- Criar: `lib/validation/catalog.ts`, `lib/actions/catalog.ts`, `app/(admin)/admin/servicos/page.tsx`, `app/(admin)/admin/barbeiros/page.tsx`, `app/(admin)/admin/clientes/page.tsx`, `app/(admin)/admin/clientes/[id]/page.tsx`, `components/admin/catalog/*`, `tests/db/catalog.test.ts`.

**Interfaces:**
- `upsertService(input)`, `setServiceActive(id, active)`, `reorderServices(ids)`.
- `createBarber(input: { name; whatsapp; email; tempPassword; bio?; photoUrl? })` — cria `users` (role `BARBER`, `mustChangePassword=true`) + `barbers` em transação.
- `updateBarber(id, input)`, `setBarberActive(id, active)`, `resetBarberPassword(id, tempPassword)`.
- `listClients(query?)`, `getClientDetail(id)`.

**Passos:**

- [ ] **9.1** Testes falhando: serviço com duração 0/241 ou preço negativo é rejeitado; duração precisa ser múltipla de 5; `planUsageCost` entre 1 e 5; desativar serviço não apaga histórico.
- [ ] **9.2** Implementar validação e actions de serviço com `requireOwner()`; testes passam.
- [ ] **9.3** Testes de barbeiro: e-mail duplicado falha; criação gera usuário e barbeiro; senha temporária não fica legível após criação (só hash); desativar esconde do público mas mantém agendamentos; excluir é proibido (só desativar).
- [ ] **9.4** Implementar cadastro de barbeiros com exibição única da senha temporária e botão "copiar"; ação "redefinir senha" para o dono.
- [ ] **9.5** Telas: serviços (lista, criar/editar, ativar/desativar, ordem), barbeiros, clientes (busca por nome/telefone, detalhe com histórico e assinaturas) — todas `requireOwner()`; barbeiro recebe 403.
- [ ] **9.6** Rodar testes e commitar: `feat(admin): services, barbers and clients management`.

**Pronto quando:** Gabriel cadastra o primeiro serviço e o agendamento público sai do estado de configuração.

---

### Task 10: Planos, assinaturas e cotas

**Fase:** 4. **Entrega:** mensalista reconhecido, cota controlada, sem estouro.

**Arquivos:**
- Criar: `lib/plans.ts`, `lib/actions/subscriptions.ts`, `app/(admin)/admin/planos/page.tsx`, `components/admin/plans/*`, `tests/unit/plans.test.ts`, `tests/db/plans.test.ts`.
- Modificar: `lib/actions/booking.ts`, `lib/actions/appointments.ts`, wizard público (etapa de telefone/resumo).

**Interfaces:**
- `getPlanEligibility(input: { phoneE164: string; serviceId: string; now: Date }): Promise<{ covered: boolean; subscriptionId?: string; remainingUses: number; usageCost: number }>`
- `consumeQuota(tx, appointmentId: string, now: Date): Promise<ActionResult<{ used: number; total: number }>>`
- `refundQuota(tx, appointmentId: string): Promise<void>`
- `createSubscription(input: { clientId; planId; startDate })`, `renewSubscription(id)`, `cancelSubscription(id)`.
- `checkPlanCoverage(input: { phone: string; serviceId: string }): Promise<ActionResult<{ covered; remainingUses; totalUses; planName? }>>` (server action para o wizard).

**Passos:**

- [ ] **10.1** Testes de unidade da matemática: cota 4, usado 1, pendentes cobertos 2 → restante 1; serviços fora da cobertura não consomem; `planUsageCost=2` consome 2; ciclo vencido não cobre.
- [ ] **10.2** Testes de integração: 4 pendentes cobertos → 5ª reserva coberta recusada com `QUOTA_EXHAUSTED`; confirmação consome 1; cancelar antes de concluir devolve; no-show mantém; renovação fecha o ciclo e zera; corrida de duas confirmações não ultrapassa a cota (`SELECT ... FOR UPDATE`).
- [ ] **10.3** Implementar `lib/plans.ts` com as funções acima; rodar e passar.
- [ ] **10.4** Integrar no booking: ao criar reserva, avaliar cobertura e gravar `coveredByPlan`, `subscriptionId`, `planUsageCost`; pendentes cobertos contam provisoriamente na cota.
- [ ] **10.5** Integrar nas actions: confirmação chama `consumeQuota`; se a cota estourou, retorna `QUOTA_EXHAUSTED` com opção `overrideCoverage=true` para confirmar como avulso; cancelamento chama `refundQuota`; manual confirmado consome na criação.
- [ ] **10.6** Wizard: ao sair do campo telefone, chama `checkPlanCoverage` e exibe "Incluso no plano — X de 4 usos" ou nada; resumo e mensagem do WhatsApp incluem a linha do plano.
- [ ] **10.7** Admin de planos: CRUD (nome, preço, cota, ciclo, serviços cobertos, ativo); no detalhe do cliente, criar/renovar/cancelar assinatura. Só `requireOwner()`.
- [ ] **10.8** Rodar testes e commitar: `feat(plans): subscriptions and quota enforcement`.

**Pronto quando:** o quinto agendamento coberto é barrado, o extrato fecha e a landing exibe o plano configurado.

---

### Task 11: Landing, SEO e acessibilidade

**Fase:** 5. **Entrega:** página que vende no nível do logo, sem dado inventado.

**Arquivos:**
- Criar: `components/site/{hero,services,plan,how-it-works,gallery,location,footer}.tsx`, `lib/queries/public-content.ts`, `app/sitemap.ts`, `app/robots.ts`, `public/images/*`, `CREDITS.md`, `tests/e2e/landing.spec.ts`.
- Modificar: `app/(site)/page.tsx`, `app/layout.tsx` (metadados), `scripts/seed.ts` (conteúdo da loja).

**Interfaces:**
- `getPublicContent(): Promise<{ settings; services; plan; hours }>` (apenas ativos, ordenados).
- Conteúdo fixo permitido: nome, endereço, Instagram e telefone da loja, vindos de `settings`.

**Passos:**

- [ ] **11.1** Obter 3 fotos de barbearia com licença Unsplash para `public/images/` e registrar autor/URL em `CREDITS.md`; se não houver rede, usar gradientes/textura e deixar o espaço marcado para substituição. Nunca copiar do Instagram.
- [ ] **11.2** Montar seções: hero escuro (`bg-ink-gradient`) com logo centrada acima do título; faixa de serviços e preços (do banco, oculta se vazio) agrupada por Individual/Combo com ordem alfabética; plano mensal com CTA para o WhatsApp da loja (sem "como funciona" — removido em 05/12/2026); galeria reduzida a 2 fotos + link para `instagram.com/magnus._barbearia`; endereço com mapa embed (`maps.google.com/maps?q=...&output=embed`), horários formatados; rodapé com Instagram, WhatsApp e Área da equipe (sem "Agendar horário" — removido em 05/12/2026). Header sem botão "Agendar" (mantido só o CTA do hero) — removido em 05/12/2026.
- [ ] **11.3** Aplicar proporção da nova distribuição de peso (retheme reverso): `gold` dominante (50%), `bronze-700` (26%), `bronze-600` (13%), `ink-950` (3%), `ink-900` (8%). Títulos Cinzel; corpo Inter; nenhum texto branco sobre verde. CTA usa `ink-950` sobre `gold-gradient` para legibilidade.
- [ ] **11.4** SEO: `metadata` com título/descrição/OG (logo), `LocalBusiness` JSON-LD com endereço, telefone, horário e `sameAs` do Instagram; `sitemap.ts` e `robots.ts` bloqueando `/admin` e `/agendar/confirmacao`. Domínio canônico `https://magnus-barbearia-rs.vercel.app` (domínios `magnus-barbearia.vercel.app` e `magnus-barbearia-kappa.vercel.app` removidos — pertenciam a outros projetos).
- [ ] **11.5** Acessibilidade: hierarquia de headings, alt descritivo, foco visível, menu mobile por teclado, `prefers-reduced-motion`; rodar `@axe-core/playwright` na home e no wizard sem violações críticas.
- [ ] **11.6** Performance: `next/image` com dimensões, sem bibliotecas de animação pesadas; medir Lighthouse mobile (≥ 90 em performance e acessibilidade).
- [ ] **11.7** Testes e2e de conteúdo: preços vêm do banco (semear um serviço de teste), nenhum texto "R$" hardcoded, links de Instagram/WhatsApp/mapa corretos. Commitar: `feat(site): landing, seo and accessibility`.

**Pronto quando:** landing real, rápida e acessível; CTA leva ao wizard.

---

### Task 12: Expiração agendada, E2E, CI e deploy

**Fase:** 6. **Entrega:** produção com rede de segurança.

**Arquivos:**
- Criar: `app/api/cron/expire/route.ts`, `vercel.json`, `playwright.config.ts`, `e2e/booking-flow.spec.ts`, `e2e/admin-flow.spec.ts`, `.github/workflows/ci.yml`, `README.md` (runbook), `tests/db/cron.test.ts`.

**Interfaces:**
- `GET /api/cron/expire` exige `Authorization: Bearer ${CRON_SECRET}`, chama `expireStalePending` global e responde `{ expired: number }`.

**Passos:**

- [ ] **12.1** Teste de integração: sem segredo → 401; com segredo → expira pendentes vencidos e mantém os válidos.
- [ ] **12.2** Implementar a rota e `vercel.json` com cron diário `0 3 * * *`; documentar que o plano Hobby permite cron diário e que a varredura transacional do booking cobre o intervalo.
- [ ] **12.3** Playwright: fluxo público completo (serviço → barbeiro → data → hora → nome/telefone → confirmação → URL do WhatsApp com texto esperado) e fluxo admin (login → confirmar pendente → aparece na agenda → cancelar). Rodar contra banco de teste semeado.
- [ ] **12.4** CI: serviço `postgres:16`, migrações, typecheck, lint, `test:unit`, `test:db`, build e Playwright; cache do pnpm.
- [ ] **12.5** Criar projeto Neon, aplicar migrações no banco de produção, rodar seed do dono e configurar envs na Vercel (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `OWNER_*` apenas no seed, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL=https://magnus-barbearia-rs.vercel.app`).
- [ ] **12.6** Deploy em `https://magnus-barbearia-rs.vercel.app` (já em produção desde 05/12/2026); smoke test: login do dono, cadastro de um serviço real, reserva pública e confirmação.
- [ ] **12.7** README/runbook: como rodar local, migrar, semear, redefinir senha, restaurar backup lógico semanal e trocar fotos/domínio. Commitar: `chore: deploy, cron and e2e`.

**Pronto quando:** produção no ar, cron protegido, E2E verde e runbook escrito.

---

## Autoverificação do plano

- **Cobertura da spec:** reserva pública (T6/T7), WhatsApp (T7), admin por papel (T3/T8), manual/bloqueio (T8), serviços/barbeiros/clientes (T9), planos (T10), landing (T11), expiração (T6/T12), configuração (T4), segurança (T3/T6/T10), deploy (T12).
- **Consistência de nomes:** `getAvailableSlots`, `createPublicBooking`, `expireStalePending`, `buildWhatsAppUrl`, `getPlanEligibility`, `consumeQuota`/`refundQuota`, `assertTransition`, `ActionResult` definidos uma vez e reutilizados.
- **Foco de revisão:** cada um dos 5 itens tem teste na tarefa dona do código (T6, T6, T6/T8, T10, T7).
- **Fora de escopo preservado:** nenhuma tarefa cria pagamento, lembrete automático, login de cliente ou multi-tenant.
- **Paleta:** retheme reverso em 08/12/2026 para a nova distribuição de peso (gold dominante). Testes de contraste em `tests/theme/contrast.test.ts` validados.
- **Landing:** seções "Como Funciona" removida, botão "Agendar" do header removido, link "Agendar horário" do footer removido, hero usa logo da marca (`/images/logo.png`) com `object-contain`, galeria reduzida a 2 fotos (tudo em 05/12/2026).

## Execução

Método escolhido: **nativa** — um agente implementa as tarefas em sequência, com revisão independente ao final. Começar pela Tarefa 1, commit por tarefa, rodando `pnpm typecheck && pnpm lint && pnpm test:unit` antes de cada commit e `pnpm test:db` nas tarefas de banco.
