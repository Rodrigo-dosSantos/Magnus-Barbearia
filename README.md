# Magnus Barbearia

Sistema de agendamento da Magnus Barbearia (Caxias do Sul-RS).

- Landing pública, reserva sem conta e entrega do pedido no WhatsApp do barbeiro.
- Painel multi-barbeiro com confirmação, encaixe manual, bloqueios e planos mensais.
- Next.js 15 + Postgres (Neon) + Drizzle, deploy na Vercel.

O plano de implementação está em `plan/magnus-barbearia-plano.md`.

## Desenvolvimento

```bash
cp .env.example .env
npm install
npm run dev
```

Testes: `npm run test:unit`; integração: `npm run test:db` (requer Postgres local).
