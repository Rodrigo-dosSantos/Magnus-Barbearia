import type { PublicPlan, PublicContent } from "@/lib/queries/public-content";
import { formatPrice } from "@/lib/site";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { CrownMark } from "./crown-mark";
import { CrownRule } from "./crown-rule";
import { SectionHeading } from "./section-heading";

export function PlanSection({
  plans,
  settings,
}: {
  plans: PublicPlan[];
  settings: PublicContent["settings"];
}) {
  if (plans.length === 0) {
    return null;
  }

  return (
    <section id="plano" className="relative overflow-hidden bg-navy-gradient py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 80% 20%, rgba(210,169,89,0.16), transparent 45%)",
        }}
      />
      <div className="relative mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            tone="dark"
            eyebrow="Assinatura"
            title="Plano mensal"
            description="Atendimentos inclusos, pagamento na barbearia e horário marcado por você."
          />
          <CrownMark className="h-14 w-14 text-gold-500/40" />
        </div>

        <CrownRule tone="dark" className="mt-8" />

        <div
          className={
            plans.length === 1
              ? "mt-8 grid gap-4 md:grid-cols-[1.15fr_0.85fr]"
              : "mt-8 grid gap-4 md:grid-cols-2"
          }
        >
          {plans.map((plan) => {
            const message = `Olá! Quero saber mais sobre o plano ${plan.name} da Magnus.`;

            return (
              <article
                key={plan.id}
                className="flex flex-col rounded-3xl border border-gold-500/30 bg-white/[0.04] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl text-gold-500">
                      {plan.name}
                    </h3>
                    <p className="mt-1 text-sm text-gold-100/65">
                      {plan.quota} atendimentos a cada {plan.cycleDays} dias
                    </p>
                  </div>
                  <p className="font-display text-3xl text-gold-500">
                    {formatPrice(plan.priceCents)}
                  </p>
                </div>

                {plan.description ? (
                  <p className="mt-3 text-sm leading-relaxed text-gold-100/70">
                    {plan.description}
                  </p>
                ) : null}

                <ul className="mt-4 flex-1 space-y-2 text-sm text-gold-100/70">
                  {plan.services.length === 0 ? (
                    <li>Serviços cobertos informados na barbearia.</li>
                  ) : (
                    plan.services.map((service) => (
                      <li key={service} className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rotate-45 bg-gold-500"
                        />
                        {service}
                      </li>
                    ))
                  )}
                </ul>

                <a
                  href={buildWhatsAppUrl(settings.shopWhatsappE164, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-green-gradient px-6 text-sm font-semibold text-navy-900 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                >
                  Quero assinar
                </a>

                <p className="mt-3 text-xs text-gold-100/75">
                  A assinatura é paga fora do sistema. O barbeiro ativa o plano
                  no seu cadastro.
                </p>
              </article>
            );
          })}

          {plans.length === 1 ? (
            <aside className="rounded-3xl border border-gold-500/20 bg-white/[0.02] p-6">
              <h3 className="font-display text-xl text-gold-500">
                Como funciona o plano
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-gold-100/75">
                <li>Pagamento na barbearia, fora do sistema.</li>
                <li>O barbeiro ativa o plano no seu cadastro.</li>
                <li>
                  O ciclo é de {plans[0].cycleDays} dias a partir da ativação.
                </li>
                <li>Você agenda o horário como qualquer outro serviço.</li>
              </ul>
              <p className="mt-5 text-xs leading-relaxed text-gold-100/70">
                Combos podem consumir mais de um uso; o barbeiro confirma antes
                de ativar.
              </p>
            </aside>
          ) : null}
        </div>
      </div>
    </section>
  );
}
