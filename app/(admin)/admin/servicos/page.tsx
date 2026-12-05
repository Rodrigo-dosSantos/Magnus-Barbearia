import { ServiceForm, type ServiceFormValue } from "@/components/admin/catalog/service-form";
import { Badge } from "@/components/ui/badge";
import { toggleServiceFormAction } from "./actions";
import { requireOwner } from "@/lib/authz";
import { getAllServices } from "@/lib/queries/catalog";

export const metadata = { title: "Serviços" };
export const dynamic = "force-dynamic";

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function ServicesPage() {
  await requireOwner();
  const list = await getAllServices();

  const values: ServiceFormValue[] = list.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    priceCents: service.priceCents,
    durationMin: service.durationMin,
    kind: service.kind,
    planUsageCost: service.planUsageCost,
    displayOrder: service.displayOrder,
  }));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          Catálogo
        </p>
        <h1 className="mt-1 font-display text-3xl text-parchment-100">Serviços</h1>
        <p className="mt-2 text-parchment-400">
          Preços, duração e custo no plano. Serviços não são excluídos — apenas
          desativados, para preservar o histórico.
        </p>
      </header>

      <details className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4" open>
        <summary className="cursor-pointer font-semibold text-parchment-100">
          Novo serviço
        </summary>
        <div className="mt-4">
          <ServiceForm />
        </div>
      </details>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-bronze-600/80 px-4 py-6 text-sm text-parchment-400">
          Nenhum serviço cadastrado. O agendamento público fica desativado até
          o primeiro serviço ativo.
        </p>
      ) : (
        <ul className="space-y-3">
          {values.map((service) => {
            const row = list.find((item) => item.id === service.id);

            if (!row) {
              return null;
            }

            return (
              <li
                key={service.id}
                className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-parchment-100">
                        {service.name}
                      </h2>
                      <Badge tone={service.kind === "COMBO" ? "accent" : "neutral"}>
                        {service.kind === "COMBO" ? "Combo" : "Individual"}
                      </Badge>
                      <Badge tone={row.active ? "solid" : "neutral"}>
                        {row.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-parchment-400">
                      {formatPrice(service.priceCents)} ·{" "}
                      {service.durationMin} min · {service.planUsageCost} uso(s)
                      no plano
                    </p>
                  </div>

                  <form action={toggleServiceFormAction}>
                    <input type="hidden" name="id" value={service.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={String(!row.active)}
                    />
                    <button
                      type="submit"
                      className={`rounded-full px-4 py-2 text-xs font-semibold ${
                        row.active
                          ? "bg-danger/10 text-danger"
                          : "bg-gold/20 text-gold"
                      }`}
                    >
                      {row.active ? "Desativar" : "Ativar"}
                    </button>
                  </form>
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-gold">
                    Editar
                  </summary>
                  <div className="mt-3">
                    <ServiceForm service={service} />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
