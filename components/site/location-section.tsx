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
      className="border-y border-gold-500/20 bg-sand/50 py-16 sm:py-20"
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <SectionHeading
            eyebrow="Endereço"
            title="Onde estamos"
            description={addressLine}
          />

          <div className="mt-6 rounded-2xl border border-gold-500/25 bg-white p-5">
            <h3 className="font-display text-lg text-navy-900">
              Horário de funcionamento
            </h3>
            <dl className="mt-3 divide-y divide-navy-900/10 text-sm">
              {weekdayNames.map((day, weekday) => {
                const windows = hours.filter(
                  (hour) => hour.weekday === weekday,
                );

                return (
                  <div
                    key={day}
                    className="flex items-center justify-between gap-4 py-2"
                  >
                    <dt className="text-navy-900/70">{day}</dt>
                    <dd className="text-right font-medium text-navy-900">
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
              className="inline-flex h-12 items-center justify-center rounded-full bg-green-gradient px-6 text-sm font-semibold text-navy-900 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              Falar no WhatsApp
            </a>
            <a
              href={`tel:${shopWhatsapp}`}
              className="inline-flex h-12 items-center justify-center rounded-full border border-navy-900/15 px-6 text-sm font-semibold text-navy-900 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              {formatPhoneBR(shopWhatsapp)}
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-gold-500/30 bg-white">
          <iframe
            title="Mapa da Magnus Barbearia em Caxias do Sul"
            src={mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-80 w-full lg:h-[420px]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gold-500/20 px-4 py-3 text-sm">
            <span className="text-navy-900/70">Mapa interativo</span>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(addressLine)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold-700 underline decoration-gold-500/40 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              Abrir no Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
