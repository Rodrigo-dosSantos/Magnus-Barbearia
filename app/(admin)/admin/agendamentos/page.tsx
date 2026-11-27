import { formatInTimeZone } from "date-fns-tz";
import { AppointmentActions } from "@/components/admin/agenda/appointment-actions";
import { StatusBadge } from "@/components/admin/agenda/status-badge";
import type { AppointmentStatus } from "@/db/schema";
import { requireUser } from "@/lib/authz";
import { getAppointmentsList } from "@/lib/queries/agenda";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Agendamentos" };
export const dynamic = "force-dynamic";

const statuses: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELED",
  "EXPIRED",
];

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  COMPLETED: "Concluído",
  NO_SHOW: "Não veio",
  CANCELED: "Cancelado",
  EXPIRED: "Expirado",
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const scope = user.role === "BARBER" ? user.barberId : null;
  const settings = await getSettings();

  const status =
    params.status && statuses.includes(params.status as AppointmentStatus)
      ? (params.status as AppointmentStatus)
      : "ALL";
  const query = (params.q ?? "").trim();

  const appointments = await getAppointmentsList({
    barberId: scope,
    status,
    query,
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
          Histórico
        </p>
        <h1 className="mt-1 font-display text-3xl text-navy-900">
          Agendamentos
        </h1>
        <p className="mt-2 text-navy-900/60">
          {appointments.length} resultado(s) — os 100 mais recentes.
        </p>
      </header>

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-navy-900/10 bg-white p-4">
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor="q" className="text-xs font-medium text-navy-900/60">
            Buscar cliente
          </label>
          <input
            id="q"
            name="q"
            defaultValue={query}
            placeholder="Nome ou telefone"
            className="h-12 w-full rounded-xl border border-navy-900/15 bg-white px-4 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="status" className="text-xs font-medium text-navy-900/60">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="h-12 rounded-xl border border-navy-900/15 bg-white px-3 text-base focus-visible:border-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40"
          >
            <option value="ALL">Todos</option>
            {statuses.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="h-12 rounded-full bg-navy-900 px-6 text-sm font-semibold text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          Filtrar
        </button>
      </form>

      {appointments.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-900/15 px-4 py-6 text-sm text-navy-900/50">
          Nenhum agendamento encontrado com esses filtros.
        </p>
      ) : (
        <ul className="divide-y divide-navy-900/10 rounded-2xl border border-navy-900/10 bg-white">
          {appointments.map((appointment) => (
            <li key={appointment.id} className="space-y-2 px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    {formatInTimeZone(
                      appointment.startsAt,
                      settings.timezone,
                      "dd/MM/yyyy 'às' HH:mm",
                    )}{" "}
                    · {appointment.clientName}
                  </p>
                  <p className="text-xs text-navy-900/55">
                    {appointment.serviceName} · {appointment.barberName}
                    {appointment.coveredByPlan ? " · Plano" : ""}
                  </p>
                </div>
                <StatusBadge status={appointment.status} />
              </div>
              <AppointmentActions
                id={appointment.id}
                status={appointment.status}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
