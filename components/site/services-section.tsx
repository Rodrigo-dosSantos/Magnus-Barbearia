import Link from "next/link";
import type { PublicService } from "@/lib/queries/public-content";
import {
  formatDuration,
  formatPrice,
  groupServicesByKind,
} from "@/lib/site";
import { CrownRule } from "./crown-rule";
import { SectionHeading } from "./section-heading";

export function ServicesSection({ services }: { services: PublicService[] }) {
  const groups = groupServicesByKind(services);

  return (
    <section id="servicos" className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading
          eyebrow="Cardápio"
          title="Serviços"
          description="Preço e duração reais, cadastrados pela barbearia. O horário é escolhido por você."
        />
        <Link
          href="/agendar"
          className="inline-flex h-12 items-center justify-center rounded-full border border-ink-950/20 bg-ink-950/10 px-6 text-sm font-semibold text-bronze-700 transition hover:bg-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          Escolher horário
        </Link>
      </div>

      <CrownRule className="mt-8" />

      {services.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-bronze-600 bg-ink-950/10/70 px-5 py-6 text-sm text-ink-950/70">
          O cardápio está em atualização. Fale com a gente no WhatsApp para
          conhecer os serviços disponíveis.
        </p>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map((group) => (
            <section
              key={group.kind}
              aria-labelledby={`servicos-${group.kind.toLowerCase()}`}
            >
              <div className="flex items-center gap-3">
                <h3
                  id={`servicos-${group.kind.toLowerCase()}`}
                  className="font-display text-2xl text-ink-950/90"
                >
                  {group.label}
                </h3>
                <span
                  aria-hidden="true"
                  className="h-px flex-1 bg-gold/30"
                />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function ServiceCard({ service }: { service: PublicService }) {
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-ink-950/20 bg-ink-950/10 p-5 shadow-[0_18px_40px_-36px_rgba(0,0,0,0.9)]">
      <h4 className="font-display text-xl text-ink-950/90">{service.name}</h4>

      {service.description ? (
        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-950/70">
          {service.description}
        </p>
      ) : (
        <div className="flex-1" />
      )}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-2 border-t border-bronze-700/70 pt-4">
        <p className="text-sm text-ink-950/70">
          {formatDuration(service.durationMin)}
        </p>
        <p className="whitespace-nowrap font-display text-2xl text-bronze-700">
          {formatPrice(service.priceCents)}
        </p>
      </div>
    </article>
  );
}
