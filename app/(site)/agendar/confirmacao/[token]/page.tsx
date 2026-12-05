import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmationCountdown } from "@/components/site/confirmation-countdown";
import { maskPhone } from "@/lib/phone";
import { getAppointmentByToken } from "@/lib/queries/public-appointment";
import { projectPlanUsage } from "@/lib/plans/display";
import { getSettings } from "@/lib/settings";
import { buildBookingMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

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
  const code = appointment.token.slice(0, 8).toUpperCase();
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
  const now = new Date();
  const activePending =
    appointment.status === "PENDING" &&
    (!appointment.expiresAt || appointment.expiresAt > now);
  const expiredPending =
    appointment.status === "PENDING" && !activePending;
  const isPending = activePending;
  const canSend = activePending || appointment.status === "CONFIRMED";

  const plan =
    appointment.coveredByPlan &&
    appointment.planName &&
    appointment.planQuota !== null &&
    appointment.planUsed !== null
      ? {
          name: appointment.planName,
          used: projectPlanUsage({
            used: appointment.planUsed,
            total: appointment.planQuota,
            cost: appointment.planUsageCost,
            consumed: Boolean(appointment.planConsumedAt),
          }),
          total: appointment.planQuota,
        }
      : undefined;

  const message = buildBookingMessage({
    code,
    serviceName: appointment.serviceName,
    durationMin: appointment.durationMin,
    startsAt: appointment.startsAt,
    timezone: settings.timezone,
    barberName: appointment.barberName,
    clientName: appointment.clientName,
    phoneE164: appointment.clientPhone,
    plan,
  });
  const whatsappUrl = buildWhatsAppUrl(
    appointment.barberWhatsapp,
    message,
  );

  return (
    <main className="min-h-dvh bg-ink-950 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm text-parchment-400 underline">
          ← Magnus Barbearia
        </Link>

        <div className="mt-6 rounded-3xl border border-bronze-700/70 bg-ink-900 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            Pedido enviado
          </p>
          <h1 className="mt-2 font-display text-3xl text-parchment-100">
            {expiredPending
              ? "Expirado"
              : statusLabels[appointment.status] ?? appointment.status}
          </h1>
          <p className="mt-3 text-parchment-400">
            {expiredPending
              ? "Esta reserva expirou e o horário voltou a ficar livre. Escolha um novo horário para reservar de novo."
              : isPending
                ? "Seu horário está reservado. Agora envie a mensagem para o barbeiro confirmar a conversa."
                : appointment.status === "CONFIRMED"
                  ? "Seu horário está confirmado. Se precisar remarcar, fale com o barbeiro no WhatsApp."
                  : "Este é o resumo do seu agendamento."}
          </p>

          {isPending && appointment.expiresAt ? (
            <p className="mt-3 rounded-xl bg-gold/10 px-4 py-3 text-sm text-parchment-100">
              A reserva expira em{" "}
              <ConfirmationCountdown
                expiresAt={appointment.expiresAt.toISOString()}
              />
              . Depois disso, o horário volta a ficar livre.
            </p>
          ) : null}

          <dl className="mt-6 divide-y divide-bronze-700/70">
            <Row label="Código" value={code} />
            <Row label="Serviço" value={appointment.serviceName} />
            <Row label="Barbeiro" value={appointment.barberName} />
            <Row label="Data" value={dateLabel} />
            <Row label="Horário" value={timeLabel} />
            <Row label="Cliente" value={appointment.clientName} />
            <Row label="WhatsApp" value={maskPhone(appointment.clientPhone)} />
            {plan ? (
              <Row
                label="Plano"
                value={`${plan.name} · ${plan.used} de ${plan.total} usos`}
              />
            ) : null}
          </dl>

          {canSend ? (
            <div className="mt-6 space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-14 w-full items-center justify-center rounded-full bg-gold-gradient px-6 text-base font-semibold text-ink-950 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Enviar no WhatsApp
              </a>
              <p className="text-xs text-parchment-400">
                O botão abre a conversa com o barbeiro e a mensagem já vai
                preenchida — basta apertar enviar.
              </p>
            </div>
          ) : null}

          <details className="mt-6 rounded-xl border border-bronze-700/70 bg-ink-950 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-parchment-100">
              Ver mensagem que será enviada
            </summary>
            <pre className="mt-3 whitespace-pre-wrap text-sm text-parchment-400">
              {message}
            </pre>
          </details>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/agendar"
              className="inline-flex h-12 items-center justify-center rounded-full border border-gold/40 bg-ink-900 px-6 text-sm font-semibold text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Fazer outra reserva
            </Link>
            <Link
              href="/"
              className="inline-flex h-12 items-center justify-center rounded-full px-4 text-sm font-semibold text-parchment-400 underline"
            >
              Voltar ao início
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-sm text-parchment-400">{label}</dt>
      <dd className="text-right text-sm font-medium text-parchment-100">{value}</dd>
    </div>
  );
}
