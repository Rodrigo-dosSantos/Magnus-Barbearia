import type { PublicHour } from "@/lib/queries/public-content";
import { formatPhoneBR } from "@/lib/phone";
import { dayWindowsLabel, weekdayNames } from "@/lib/site";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { SectionHeading } from "./section-heading";

export function LocationSection({
  addressLine,
  shopWhatsapp,
  hours,
}: {
  addressLine: string;
  shopWhatsapp: string;
  hours: PublicHour[];
}) {
  const mapsEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(
    addressLine,
  )}&output=embed`;
  const message =
    "Olá! Gostaria de falar com a Magnus sobre um horário.";

  return (
    <section
      id="onde-estamos"
      className="border-y border-gold/50 bg-ink-900 py-16 sm:py-20"
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <SectionHeading
            eyebrow="Endereço"
            title="Onde estamos"
            description={addressLine}
          />

          <div className="mt-6 rounded-2xl border border-gold/40 bg-ink-900 p-5">
            <h3 className="font-display text-lg text-parchment-100">
              Horário de funcionamento
            </h3>
            <dl className="mt-3 divide-y divide-bronze-700/70 text-sm">
              {weekdayNames.map((day, weekday) => {
                const windows = hours.filter(
                  (hour) => hour.weekday === weekday,
                );

                return (
                  <div
                    key={day}
                    className="flex items-center justify-between gap-4 py-2"
                  >
                    <dt className="text-parchment-400">{day}</dt>
                    <dd className="text-right font-medium text-parchment-100">
                      {dayWindowsLabel(windows)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={buildWhatsAppUrl(shopWhatsapp, message)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center rounded-full bg-gold-gradient px-6 text-sm font-semibold text-ink-950 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Falar no WhatsApp
            </a>
            <a
              href={`tel:${shopWhatsapp}`}
              className="inline-flex h-12 items-center justify-center rounded-full border border-bronze-600/80 px-6 text-sm font-semibold text-parchment-100 transition hover:bg-bronze-600/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {formatPhoneBR(shopWhatsapp)}
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-gold/60 bg-ink-900">
          <iframe
            title="Mapa da Magnus Barbearia em Caxias do Sul"
            src={mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-80 w-full lg:h-[420px]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gold/40 px-4 py-3 text-sm">
            <span className="text-parchment-400">Mapa interativo</span>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(addressLine)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold underline decoration-gold/60 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Abrir no Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
