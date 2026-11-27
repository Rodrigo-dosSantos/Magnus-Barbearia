import Link from "next/link";
import { requireOwner } from "@/lib/authz";
import { formatPhoneBR } from "@/lib/phone";
import { listClients } from "@/lib/queries/catalog";

export const metadata = { title: "Clientes" };
export const dynamic = "force-dynamic";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireOwner();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const clients = await listClients(query);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
          Base
        </p>
        <h1 className="mt-1 font-display text-3xl text-navy-900">Clientes</h1>
        <p className="mt-2 text-navy-900/60">
          {clients.length} cliente(s) — os 100 primeiros. A identidade é o
          WhatsApp.
        </p>
      </header>

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor="q" className="text-xs font-medium text-navy-900/60">
            Buscar por nome ou telefone
          </label>
          <input
            id="q"
            name="q"
            defaultValue={query}
            className="h-12 w-full rounded-xl border border-navy-900/15 bg-white px-4 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          />
        </div>
        <button
          type="submit"
          className="h-12 rounded-full bg-navy-900 px-6 text-sm font-semibold text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          Buscar
        </button>
      </form>

      {clients.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-900/15 px-4 py-6 text-sm text-navy-900/50">
          Nenhum cliente encontrado.
        </p>
      ) : (
        <ul className="divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white">
          {clients.map((client) => (
            <li key={client.id}>
              <Link
                href={`/admin/clientes/${client.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-gold-100/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                <span>
                  <span className="block text-sm font-medium text-navy-900">
                    {client.name}
                  </span>
                  <span className="block text-xs text-navy-900/55">
                    {formatPhoneBR(client.phoneE164)}
                  </span>
                </span>
                <span className="text-gold-600" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
