import Image from "next/image";
import Link from "next/link";
import { openDaysLabel } from "@/lib/site";
import type { PublicHour } from "@/lib/queries/public-content";
import { PoleStripe } from "./pole-stripe";

export function Hero({
  addressLine,
  hours,
}: {
  addressLine: string;
  hours: PublicHour[];
}) {
  const street = addressLine.split("—")[0]?.trim() || addressLine;

  return (
    <section className="relative overflow-hidden bg-navy-gradient">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 18%, rgba(210,169,89,0.18), transparent 42%), radial-gradient(circle at 82% 80%, rgba(148,199,62,0.08), transparent 36%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(251,246,236,0.9) 0.5px, transparent 0.5px)",
          backgroundSize: "5px 5px",
        }}
      />

      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
        <div>
          <div className="flex items-center gap-3">
            <PoleStripe className="h-2 w-24 rounded-full" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-gold-500">
              Caxias do Sul · Cidade Nova
            </p>
          </div>

          <h1 className="mt-6 font-display text-4xl leading-[1.04] text-gold-500 sm:text-6xl">
            A cadeira reservada para você.
          </h1>

          <p className="mt-5 max-w-lg text-lg leading-relaxed text-gold-100/75">
            Corte, barba e plano mensal na Magnus. Escolha o horário no site e
            confirme a conversa com o barbeiro no WhatsApp.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/agendar"
              className="inline-flex h-14 items-center justify-center rounded-full bg-green-gradient px-8 text-base font-semibold text-navy-900 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
            >
              Agendar horário
            </Link>
            <a
              href="#servicos"
              className="inline-flex h-14 items-center justify-center rounded-full border border-gold-500/50 px-8 text-base font-semibold text-gold-500 transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              Ver serviços
            </a>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-2 gap-5 border-t border-gold-500/20 pt-5">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-500">
                Endereço
              </dt>
              <dd className="mt-1 text-sm text-gold-100">{street}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold-500">
                Funcionamento
              </dt>
              <dd className="mt-1 text-sm text-gold-100">
                {openDaysLabel(hours)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-t-[10rem] border border-gold-500/25"
          />
          <div className="relative overflow-hidden rounded-t-[9rem] border border-gold-500/50">
            <Image
              src="/images/interior.jpg"
              alt="Interior de barbearia com cadeiras de couro, espelhos e iluminação quente"
              width={1400}
              height={930}
              priority
              sizes="(min-width: 1024px) 420px, 90vw"
              className="h-[380px] w-full object-cover sm:h-[520px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900/85 via-navy-900/10 to-transparent" />
            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-gold-500">Magnus</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-gold-100/75">
                  Barbearia
                </p>
              </div>
              <PoleStripe className="h-10 w-2 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
