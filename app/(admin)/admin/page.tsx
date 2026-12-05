import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { AppointmentActions } from "@/components/admin/agenda/appointment-actions";
import { ExpiryCountdown } from "@/components/admin/agenda/expiry-countdown";
import { StatusBadge } from "@/components/admin/agenda/status-badge";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/authz";
import {
  getAgendaDay,
  getPendingAppointments,
} from "@/lib/queries/agenda";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Painel" };

export default async function AdminHomePage() {
  const user = await requireUser();
  const scope = user.role === "BARBER" ? user.barberId : null;
  const settings = await getSettings();
  const today = formatInTimeZone(
    new Date(),
    settings.timezone,
    "yyyy-MM-dd",
  );

  const [pending, agenda] = await Promise.all([
    getPendingAppointments(scope),
    getAgendaDay(today, scope),
  ]);

  const now = new Date();
  const upcoming = agenda.appointments.filter(
    (appointment) => appointment.startsAt >= now,
  );
  const next = upcoming[0];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          {formatInTimeZone(
            now,
            settings.timezone,
            "EEEE, dd 'de' MMMM",
            { locale: ptBR },
          )}
        </p>
        <h1 className="mt-1 font-display text-3xl text-parchment-100">Painel</h1>
        <p className="mt-2 text-parchment-400">
          {user.role === "OWNER"
            ? "Visão geral da barbearia em tempo real."
            : "Seus pedidos e sua agenda do dia."}
        </p>
      </header>

      <section aria-labelledby="pending-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pending-title" className="font-display text-xl text-parchment-100">
            Pedidos aguardando confirmação
          </h2>
          <span className="rounded-full bg-gold/10 px-3 py-1 text-xs font-semibold text-parchment-100">
            {pending.length}
          </span>
        </div>

        {pending.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-bronze-600/80 px-4 py-6 text-sm text-parchment-400">
            Nenhum pedido pendente agora.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {pending.map((appointment) => (
              <Card key={appointment.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-parchment-100">
                      {appointment.clientName}
                    </p>
                    <p className="text-sm text-parchment-400">
                      {appointment.serviceName} ·{" "}
                      {formatInTimeZone(
                        appointment.startsAt,
                        settings.timezone,
                        "dd/MM 'às' HH:mm",
                      )}
                    </p>
                    {user.role === "OWNER" ? (
                      <p className="text-xs text-parchment-400">
                        {appointment.barberName}
                      </p>
                    ) : null}
                  </div>
                  <StatusBadge status={appointment.status} />
                </div>

                {appointment.expiresAt ? (
                  <p className="text-xs text-parchment-400">
                    <ExpiryCountdown
                      expiresAt={appointment.expiresAt.toISOString()}
                      fallback={`expira às ${formatInTimeZone(
                        appointment.expiresAt,
                        settings.timezone,
                        "HH:mm",
                      )}`}
                    />
                  </p>
                ) : null}

                <AppointmentActions
                  id={appointment.id}
                  status={appointment.status}
                />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="today-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="today-title" className="font-display text-xl text-parchment-100">
            Hoje
          </h2>
          <Link
            href={`/admin/agenda?date=${today}`}
            className="text-sm font-semibold text-gold underline"
          >
            Ver agenda
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-parchment-400">
              Agendamentos
            </p>
            <p className="mt-1 text-2xl font-semibold text-parchment-100">
              {agenda.appointments.length}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-parchment-400">
              Confirmados
            </p>
            <p className="mt-1 text-2xl font-semibold text-parchment-100">
              {
                agenda.appointments.filter(
                  (appointment) => appointment.status === "CONFIRMED",
                ).length
              }
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-parchment-400">
              Próximo
            </p>
            <p className="mt-1 text-lg font-semibold text-parchment-100">
              {next
                ? `${formatInTimeZone(
                    next.startsAt,
                    settings.timezone,
                    "HH:mm",
                  )} · ${next.clientName}`
                : "—"}
            </p>
          </Card>
        </div>

        {agenda.appointments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-bronze-600/80 px-4 py-6 text-sm text-parchment-400">
            Nenhum agendamento hoje.
          </p>
        ) : (
          <ul className="divide-y divide-bronze-700/70 rounded-2xl border border-bronze-700/70 bg-ink-900">
            {agenda.appointments.map((appointment) => (
              <li
                key={appointment.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-4">
                  <span className="w-14 text-sm font-semibold text-parchment-100">
                    {formatInTimeZone(
                      appointment.startsAt,
                      settings.timezone,
                      "HH:mm",
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-parchment-100">
                      {appointment.clientName}
                    </p>
                    <p className="text-xs text-parchment-400">
                      {appointment.serviceName}
                      {user.role === "OWNER"
                        ? ` · ${appointment.barberName}`
                        : ""}
                    </p>
                  </div>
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
