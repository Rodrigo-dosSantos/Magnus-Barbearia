import { formatInTimeZone } from "date-fns-tz";
import { ptBR } from "date-fns/locale";
import { formatPhoneBR } from "./phone";

export type BookingMessageContext = {
  code: string;
  serviceName: string;
  durationMin: number;
  startsAt: Date;
  timezone: string;
  barberName: string;
  clientName: string;
  phoneE164: string;
  plan?: { name: string; used: number; total: number };
};

export function buildBookingMessage(context: BookingMessageContext): string {
  const firstName =
    context.barberName.trim().split(/\s+/)[0] || context.barberName;
  const date = formatInTimeZone(
    context.startsAt,
    context.timezone,
    "EEEE, dd/MM/yyyy",
    { locale: ptBR },
  );
  const time = formatInTimeZone(
    context.startsAt,
    context.timezone,
    "HH:mm",
  );

  const lines = [
    `Olá, ${firstName}! Quero confirmar meu agendamento na Magnus.`,
    "",
    `Código: ${context.code}`,
    `Serviço: ${context.serviceName} (${context.durationMin} min)`,
    `Data: ${date}`,
    `Horário: ${time}`,
    `Cliente: ${context.clientName}`,
    `Telefone: ${formatPhoneBR(context.phoneE164)}`,
  ];

  if (context.plan) {
    lines.push(
      `Plano: ${context.plan.name} (${context.plan.used} de ${context.plan.total} usos)`,
    );
  }

  lines.push("", "Aguardo sua confirmação.");

  return lines.join("\n");
}

export function buildWhatsAppUrl(phoneE164: string, text: string): string {
  const digits = phoneE164.replace(/\D/g, "");
  return `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(text)}`;
}
