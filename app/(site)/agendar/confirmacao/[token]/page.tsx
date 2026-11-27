import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppointmentByToken } from "@/lib/queries/public-appointment";
import { getSettings } from "@/lib/settings";

export const metadata = {
  title: "Pedido enviado",
  robots: { index: false, follow: false },
};

const statusLabels: Record<string, string> = {
  PENDING: "Aguardando confirmação",
  CONFIRMED: "Confirmado",
  CANCELED: "Cancelado",
  COMPLETED: "Concluído",
  NO_SHOW: "Não compareceu",
  EXPIRED: "Expirado",
};

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const appointment = await getAppointmentByToken(token);

  if (!appointment) {
    notFound();
  }

  const settings = await getSettings();
  const dateLabel = formatInTimeZone(
    appointment.startsAt,
    settings.timezone,
    "EEEE, dd 'de' MMMM 'de' yyyy",
    { locale: ptBR },
  );
  const timeLabel = formatInTimeZone(
    appointment.startsAt,
    settings.timezone,
    "HH:mm",
  );
  const expiresLabel = appointment.expiresAt
    ? formatInTimeZone(
        appointment.expiresAt,
        settings.timezone,
        "HH:mm",
      )
    : null;

  return (
    <main className="min-h-dvh bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm text-navy-900/60 underline">
          ← Magnus Barbearia
        </Link>

        <div className="mt-6 rounded-3xl border border-navy-900/10 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-600">
            Pedido enviado
          </p>
          <h1 className="mt-2 font-display text-3xl text-navy-900">
            {statusLabels[appointment.status] ?? appointment.status}
          </h1>
          <p className="mt-3 text-navy-900/60">
            {appointment.status === "PENDING"
              ? `Seu horário está reservado${expiresLabel ? ` até ${expiresLabel}` : ""}. O barbeiro confirma a conversa no WhatsApp e o painel.`
              : "Este é o resumo do seu agendamento."}
          </p>

          <dl className="mt-6 divide-y divide-navy-900/10">
            <Row label="Código" value={appointment.token.slice(0, 8).toUpperCase()} />
            <Row label="Serviço" value={appointment.serviceName} />
            <Row label="Barbeiro" value={appointment.barberName} />
            <Row label="Data" value={dateLabel} />
            <Row label="Horário" value={timeLabel} />
            <Row label="Cliente" value={appointment.clientName} />
          </dl>

          <Link
            href="/agendar"
            className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-navy-900 px-6 text-sm font-semibold text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            Fazer outra reserva
          </Link>
        </div>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-sm text-navy-900/60">{label}</dt>
      <dd className="text-right text-sm font-medium text-navy-900">{value}</dd>
    </div>
  );
}
