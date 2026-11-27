import { formatInTimeZone } from "date-fns-tz";
import { notFound } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/agenda/status-badge";
import { Badge } from "@/components/ui/badge";
import { SubscriptionForm } from "@/components/admin/plans/subscription-form";
import {
  cancelSubscriptionFormAction,
  renewSubscriptionFormAction,
} from "./actions";
import { requireOwner } from "@/lib/authz";
import { formatPhoneBR } from "@/lib/phone";
import { getClientDetail } from "@/lib/queries/catalog";
import { getActivePlans } from "@/lib/queries/plans";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Cliente" };
export const dynamic = "force-dynamic";

function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const [detail, settings, plans] = await Promise.all([
    getClientDetail(id),
    getSettings(),
    getActivePlans(),
  ]);

  const today = formatInTimeZone(new Date(), settings.timezone, "yyyy-MM-dd");

  if (!detail) {
    notFound();
  }

  const activeSubscriptions = detail.subscriptions.filter(
    (subscription) => subscription.status === "ACTIVE",
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/clientes"
          className="text-sm text-navy-900/60 underline"
        >
          ← Clientes
        </Link>
        <h1 className="mt-2 font-display text-3xl text-navy-900">
          {detail.client.name}
        </h1>
        <p className="mt-1 text-navy-900/60">
          {formatPhoneBR(detail.client.phoneE164)}
        </p>
        {detail.client.notes ? (
          <p className="mt-2 rounded-xl bg-white px-4 py-3 text-sm text-navy-900/70">
            {detail.client.notes}
          </p>
        ) : null}
      </div>

      <section className="rounded-2xl border border-navy-900/10 bg-white p-4">
        <h2 className="font-display text-xl text-navy-900">Planos</h2>
        {detail.subscriptions.length === 0 ? (
          <p className="mt-2 text-sm text-navy-900/50">
            Nenhuma assinatura registrada.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {detail.subscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream px-3 py-2"
              >
                <span>
                  <span className="block text-sm font-medium text-navy-900">
                    {subscription.planName}
                  </span>
                  <span className="block text-xs text-navy-900/55">
                    {formatInTimeZone(
                      subscription.cycleStart,
                      settings.timezone,
                      "dd/MM/yyyy",
                    )}{" "}
                    a{" "}
                    {formatInTimeZone(
                      subscription.cycleEnd,
                      settings.timezone,
                      "dd/MM/yyyy",
                    )}{" "}
                    · {subscription.usedCount} de {subscription.quotaTotal}{" "}
                    usos
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={subscription.status === "ACTIVE" ? "green" : "neutral"}
                  >
                    {subscription.status === "ACTIVE" ? "Ativo" : "Encerrado"}
                  </Badge>
                  {subscription.status === "ACTIVE" ? (
                    <>
                      <form action={renewSubscriptionFormAction}>
                        <input type="hidden" name="id" value={subscription.id} />
                        <button
                          type="submit"
                          className="rounded-lg bg-navy-900 px-3 py-2 text-xs font-semibold text-gold-500"
                        >
                          Renovar
                        </button>
                      </form>
                      <form action={cancelSubscriptionFormAction}>
                        <input type="hidden" name="id" value={subscription.id} />
                        <button
                          type="submit"
                          className="rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger"
                        >
                          Cancelar
                        </button>
                      </form>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {activeSubscriptions.length === 0 ? (
          <SubscriptionForm
            clientId={detail.client.id}
            plans={plans}
            defaultDate={today}
          />
        ) : (
          <p className="mt-2 text-xs text-navy-900/45">
            Assinaturas são pagas fora do sistema e controladas pelo dono.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-navy-900/10 bg-white p-4">
        <h2 className="font-display text-xl text-navy-900">Histórico</h2>
        {detail.history.length === 0 ? (
          <p className="mt-2 text-sm text-navy-900/50">
            Nenhum agendamento ainda.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-navy-900/10">
            {detail.history.map((appointment) => (
              <li
                key={appointment.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-navy-900">
                    {formatInTimeZone(
                      appointment.startsAt,
                      settings.timezone,
                      "dd/MM/yyyy 'às' HH:mm",
                    )}
                  </p>
                  <p className="text-xs text-navy-900/55">
                    {appointment.serviceName} · {appointment.barberName} ·{" "}
                    {appointment.coveredByPlan
                      ? "Plano"
                      : formatPrice(appointment.priceCents)}
                  </p>
                </div>
                <StatusBadge status={appointment.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
