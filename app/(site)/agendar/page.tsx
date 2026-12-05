import { addDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { barbers, services } from "@/db/schema";
import {
  BookingWizard,
  type BarberOption,
  type ServiceOption,
} from "@/components/site/booking/booking-wizard";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agendar" };

export default async function BookingPage() {
  const settings = await getSettings();

  const [serviceRows, barberRows] = await Promise.all([
    db
      .select()
      .from(services)
      .where(eq(services.active, true))
      .orderBy(asc(services.displayOrder), asc(services.name)),
    db
      .select()
      .from(barbers)
      .where(eq(barbers.active, true))
      .orderBy(asc(barbers.displayOrder), asc(barbers.name)),
  ]);

  if (serviceRows.length === 0 || barberRows.length === 0) {
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${settings.shopWhatsappE164.replace(/\D/g, "")}&text=${encodeURIComponent(
      "Olá! Gostaria de agendar um horário na Magnus.",
    )}`;

    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          Magnus Barbearia
        </p>
        <h1 className="font-display text-4xl text-parchment-100">
          Agenda em configuração
        </h1>
        <p className="max-w-md text-parchment-400">
          Estamos ajustando os serviços do agendamento online. Enquanto isso,
          fale com a gente no WhatsApp para marcar seu horário.
        </p>
        <a
          href={whatsappUrl}
          className="inline-flex h-12 items-center justify-center rounded-full bg-gold-gradient px-6 font-semibold text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Falar no WhatsApp
        </a>
        <Link href="/" className="text-sm text-parchment-400 underline">
          Voltar ao início
        </Link>
      </main>
    );
  }

  const serviceOptions: ServiceOption[] = serviceRows.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    priceCents: service.priceCents,
    durationMin: service.durationMin,
    kind: service.kind,
  }));

  const barberOptions: BarberOption[] = barberRows.map((barber) => ({
    id: barber.id,
    name: barber.name,
    bio: barber.bio,
  }));

  const today = formatInTimeZone(new Date(), settings.timezone, "yyyy-MM-dd");
  const maxDate = formatInTimeZone(
    addDays(new Date(), settings.horizonDays),
    settings.timezone,
    "yyyy-MM-dd",
  );

  return (
    <main className="min-h-dvh bg-ink-950 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-parchment-400 underline">
          ← Magnus Barbearia
        </Link>
        <h1 className="mt-4 font-display text-4xl text-parchment-100">
          Agendar horário
        </h1>
        <p className="mt-2 text-parchment-400">
          Escolha o serviço, o barbeiro e o melhor horário para você.
        </p>
        <div className="mt-8">
          <BookingWizard
            services={serviceOptions}
            barbers={barberOptions}
            today={today}
            maxDate={maxDate}
            timezone={settings.timezone}
          />
        </div>
      </div>
    </main>
  );
}
