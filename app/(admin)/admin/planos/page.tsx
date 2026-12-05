import { PlanForm, type PlanFormValue } from "@/components/admin/plans/plan-form";
import { Badge } from "@/components/ui/badge";
import { togglePlanFormAction } from "./actions";
import { requireOwner } from "@/lib/authz";
import { getAllServices } from "@/lib/queries/catalog";
import { getPlansWithServices } from "@/lib/queries/plans";

export const metadata = { title: "Planos" };
export const dynamic = "force-dynamic";

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function PlansPage() {
  await requireOwner();
  const [list, services] = await Promise.all([
    getPlansWithServices(),
    getAllServices(),
  ]);

  const serviceOptions = services
    .filter((service) => service.active)
    .map((service) => ({ id: service.id, name: service.name }));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          Assinaturas
        </p>
        <h1 className="mt-1 font-display text-3xl text-parchment-100">Planos</h1>
        <p className="mt-2 text-parchment-400">
          O pagamento acontece fora do sistema. Aqui você define cota, ciclo e
          quais serviços o plano cobre.
        </p>
      </header>

      <details className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4" open>
        <summary className="cursor-pointer font-semibold text-parchment-100">
          Novo plano
        </summary>
        <div className="mt-4">
          <PlanForm services={serviceOptions} />
        </div>
      </details>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-bronze-600/80 px-4 py-6 text-sm text-parchment-400">
          Nenhum plano cadastrado.
        </p>
      ) : (
        <ul className="space-y-3">
          {list.map((plan) => {
            const value: PlanFormValue = {
              id: plan.id,
              name: plan.name,
              description: plan.description,
              priceCents: plan.priceCents,
              quota: plan.quota,
              cycleDays: plan.cycleDays,
              serviceIds: plan.services.map((service) => service.id),
            };

            return (
              <li
                key={plan.id}
                className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-parchment-100">
                        {plan.name}
                      </h2>
                      <Badge tone={plan.active ? "solid" : "neutral"}>
                        {plan.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-parchment-400">
                      {formatPrice(plan.priceCents)} · {plan.quota} usos a cada{" "}
                      {plan.cycleDays} dias
                    </p>
                    <p className="mt-1 text-xs text-parchment-400">
                      {plan.services.length === 0
                        ? "Nenhum serviço coberto"
                        : plan.services
                            .map((service) => service.name)
                            .join(" · ")}
                    </p>
                  </div>

                  <form action={togglePlanFormAction}>
                    <input type="hidden" name="id" value={plan.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={String(!plan.active)}
                    />
                    <button
                      type="submit"
                      className={`rounded-full px-4 py-2 text-xs font-semibold ${
                        plan.active
                          ? "bg-danger/10 text-danger"
                          : "bg-gold/20 text-gold"
                      }`}
                    >
                      {plan.active ? "Desativar" : "Ativar"}
                    </button>
                  </form>
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-gold">
                    Editar
                  </summary>
                  <div className="mt-3">
                    <PlanForm plan={value} services={serviceOptions} />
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
