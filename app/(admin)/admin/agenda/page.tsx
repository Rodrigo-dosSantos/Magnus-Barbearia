import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { AppointmentActions } from "@/components/admin/agenda/appointment-actions";
import { BlockForm } from "@/components/admin/agenda/block-form";
import { ManualBookingForm } from "@/components/admin/agenda/manual-booking-form";
import { StatusBadge } from "@/components/admin/agenda/status-badge";
import { requireUser } from "@/lib/authz";
import {
  getAgendaDay,
  getAgendaOptions,
  getAgendaWeek,
  shiftDate,
  type AgendaAppointment,
  type AgendaDay,
} from "@/lib/queries/agenda";
import { getSettings } from "@/lib/settings";
import { isRealDate } from "@/lib/validation/date";

export const metadata = { title: "Agenda" };
export const dynamic = "force-dynamic";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; view?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const scope = user.role === "BARBER" ? user.barberId : null;
  const settings = await getSettings();
  const today = formatInTimeZone(new Date(), settings.timezone, "yyyy-MM-dd");
  const date =
    params.date && isRealDate(params.date) ? params.date : today;
  const view = params.view === "week" ? "week" : "day";

  const [options, data] = await Promise.all([
    getAgendaOptions(),
    view === "week"
      ? getAgendaWeek(date, scope)
      : getAgendaDay(date, scope),
  ]);

  const columns = scope
    ? options.barbers.filter((barber) => barber.id === scope)
    : [...options.barbers];

  // Barbeiros inativos com histórico no dia continuam visíveis na agenda.
  if (view === "day") {
    const dayData = data as AgendaDay;
    const known = new Set(columns.map((column) => column.id));

    for (const appointment of dayData.appointments) {
      if (!known.has(appointment.barberId)) {
        columns.push({
          id: appointment.barberId,
          name: appointment.barberName,
        });
        known.add(appointment.barberId);
      }
    }

    for (const block of dayData.blocks) {
      if (!known.has(block.barberId)) {
        columns.push({ id: block.barberId, name: block.barberName });
        known.add(block.barberId);
      }
    }
  }

  const dateLabel = formatInTimeZone(
    new Date(`${date}T12:00:00Z`),
    settings.timezone,
    "EEEE, dd 'de' MMMM 'de' yyyy",
    { locale: ptBR },
  );

  const step = view === "week" ? 7 : 1;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
              Agenda
            </p>
            <h1 className="mt-1 font-display text-3xl capitalize text-parchment-100">
              {dateLabel}
            </h1>
          </div>

          <nav className="flex items-center gap-2" aria-label="Navegação da agenda">
            <Link
              href={`/admin/agenda?date=${shiftDate(date, -step)}&view=${view}`}
              className="inline-flex h-11 items-center rounded-full border border-bronze-600/80 px-4 text-sm font-semibold"
            >
              ←
            </Link>
            <Link
              href={`/admin/agenda?date=${today}&view=${view}`}
              className="inline-flex h-11 items-center rounded-full border border-bronze-600/80 px-4 text-sm font-semibold"
            >
              Hoje
            </Link>
            <Link
              href={`/admin/agenda?date=${shiftDate(date, step)}&view=${view}`}
              className="inline-flex h-11 items-center rounded-full border border-bronze-600/80 px-4 text-sm font-semibold"
            >
              →
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/agenda?date=${date}&view=day`}
            className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
              view === "day"
                ? "bg-ink-900 text-gold ring-1 ring-gold/60"
                : "bg-ink-900 text-parchment-400 ring-1 ring-bronze-700/70"
            }`}
          >
            Dia
          </Link>
          <Link
            href={`/admin/agenda?date=${date}&view=week`}
            className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
              view === "week"
                ? "bg-ink-900 text-gold ring-1 ring-gold/60"
                : "bg-ink-900 text-parchment-400 ring-1 ring-bronze-700/70"
            }`}
          >
            Semana
          </Link>
        </div>
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <details className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4">
          <summary className="cursor-pointer font-semibold text-parchment-100">
            Novo agendamento
          </summary>
          <div className="mt-4">
            {options.services.length === 0 || options.barbers.length === 0 ? (
              <p className="text-sm text-parchment-400">
                Cadastre ao menos um barbeiro e um serviço para criar
                agendamentos.
              </p>
            ) : (
              <ManualBookingForm
                options={options}
                defaultDate={date}
                lockedBarberId={scope}
              />
            )}
          </div>
        </details>

        <details className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4">
          <summary className="cursor-pointer font-semibold text-parchment-100">
            Bloquear horário
          </summary>
          <div className="mt-4">
            {options.barbers.length === 0 ? (
              <p className="text-sm text-parchment-400">
                Cadastre ao menos um barbeiro para bloquear horários.
              </p>
            ) : (
              <BlockForm
                options={options}
                defaultDate={date}
                lockedBarberId={scope}
              />
            )}
          </div>
        </details>
      </div>

      {view === "week" ? (
        <WeekView
          days={data as AgendaDay[]}
          showBarber={user.role === "OWNER"}
          timezone={settings.timezone}
        />
      ) : (
        <DayView
          day={data as AgendaDay}
          columns={columns}
          showBarber={user.role === "OWNER"}
          timezone={settings.timezone}
        />
      )}
    </div>
  );
}

function DayView({
  day,
  columns,
  showBarber,
  timezone,
}: {
  day: AgendaDay;
  columns: { id: string; name: string }[];
  showBarber: boolean;
  timezone: string;
}) {
  if (columns.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-bronze-600/80 px-4 py-6 text-sm text-parchment-400">
        Nenhum barbeiro ativo. Cadastre um barbeiro para começar.
      </p>
    );
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {columns.map((column) => {
        const appointments = day.appointments.filter(
          (appointment) => appointment.barberId === column.id,
        );
        const blocks = day.blocks.filter(
          (block) => block.barberId === column.id,
        );

        return (
          <section
            key={column.id}
            className="min-w-[280px] flex-1 rounded-2xl border border-bronze-700/70 bg-ink-900"
            aria-label={`Agenda de ${column.name}`}
          >
            <header className="flex items-center justify-between border-b border-bronze-700/70 px-4 py-3">
              <h2 className="font-semibold text-parchment-100">{column.name}</h2>
              <span className="text-xs text-parchment-400">
                {appointments.length}
              </span>
            </header>

            <div className="space-y-2 p-3">
              {appointments.length === 0 && blocks.length === 0 ? (
                <p className="px-1 py-4 text-sm text-parchment-400">
                  Dia livre.
                </p>
              ) : null}

              {appointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  showBarber={showBarber}
                  timezone={timezone}
                />
              ))}

              {blocks.map((block) => (
                <div
                  key={block.id}
                  className="rounded-xl border border-dashed border-gold/60 bg-bronze-600/10 px-3 py-2 text-xs text-parchment-400"
                >
                  <p className="font-semibold">Bloqueado · {block.reason}</p>
                  <p>
                    {formatInTimeZone(block.startsAt, timezone, "HH:mm")}–
                    {formatInTimeZone(block.endsAt, timezone, "HH:mm")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function WeekView({
  days,
  showBarber,
  timezone,
}: {
  days: AgendaDay[];
  showBarber: boolean;
  timezone: string;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {days.map((day) => (
        <section
          key={day.date}
          className="rounded-2xl border border-bronze-700/70 bg-ink-900 p-4"
        >
          <header className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                {formatInTimeZone(
                  new Date(`${day.date}T12:00:00Z`),
                  timezone,
                  "EEEE",
                  { locale: ptBR },
                )}
              </p>
              <h2 className="font-display text-xl text-parchment-100">
                {formatInTimeZone(
                  new Date(`${day.date}T12:00:00Z`),
                  timezone,
                  "dd/MM",
                )}
              </h2>
            </div>
            <Link
              href={`/admin/agenda?date=${day.date}&view=day`}
              className="text-xs font-semibold text-gold underline"
            >
              abrir dia
            </Link>
          </header>

          {day.appointments.length === 0 ? (
            <p className="mt-3 text-sm text-parchment-400">Sem agendamentos.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {day.appointments.map((appointment) => (
                <li key={appointment.id} className="text-sm">
                  <span className="font-semibold text-parchment-100">
                    {formatInTimeZone(
                      appointment.startsAt,
                      timezone,
                      "HH:mm",
                    )}
                  </span>{" "}
                  <span className="text-parchment-400">
                    {appointment.clientName}
                  </span>
                  {showBarber ? (
                    <span className="block text-xs text-parchment-400">
                      {appointment.barberName} · {appointment.serviceName}
                    </span>
                  ) : (
                    <span className="block text-xs text-parchment-400">
                      {appointment.serviceName}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {day.blocks.length > 0 ? (
            <p className="mt-3 text-xs text-parchment-400">
              {day.blocks.length} bloqueio(s)
            </p>
          ) : null}
        </section>
      ))}
    </div>
  );
}

function AppointmentCard({
  appointment,
  showBarber,
  timezone,
}: {
  appointment: AgendaAppointment;
  showBarber: boolean;
  timezone: string;
}) {
  return (
    <article className="rounded-xl border border-bronze-700/70 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-parchment-100">
          {formatInTimeZone(appointment.startsAt, timezone, "HH:mm")}–
          {formatInTimeZone(appointment.endsAt, timezone, "HH:mm")}
        </span>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="mt-1 text-sm font-medium text-parchment-100">
        {appointment.clientName}
      </p>
      <p className="text-xs text-parchment-400">
        {appointment.serviceName} · {appointment.durationMin} min
        {showBarber ? ` · ${appointment.barberName}` : ""}
      </p>
      <p className="text-xs text-parchment-400">
        {appointment.source === "PUBLIC" ? "Site" : "Balcão"}
        {appointment.coveredByPlan ? " · Plano" : ""}
      </p>
      <div className="mt-2">
        <AppointmentActions
          id={appointment.id}
          status={appointment.status}
        />
      </div>
    </article>
  );
}
