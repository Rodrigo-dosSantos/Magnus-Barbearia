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

      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 py-16 text-center sm:py-20">
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
          <PoleStripe className="h-2 w-24 rounded-full" />
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.35em] text-gold-500">
            Caxias do Sul · Cidade Nova
          </p>
        </div>

        <div className="relative mt-8 w-full max-w-[300px] sm:max-w-[340px]">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-t-[10rem] border border-gold-500/25"
          />
          <div className="relative overflow-hidden rounded-t-[9rem] border border-gold-500/50 bg-black">
            <Image
              src="/images/logo.png"
              alt="Logo da Magnus Barbearia: águia coroada em dourado"
              width={1024}
              height={1536}
              priority
              sizes="(min-width: 1024px) 340px, 80vw"
              className="h-[280px] w-full object-contain sm:h-[340px]"
            />
          </div>
        </div>

        <h1 className="mt-8 text-balance font-display text-4xl leading-[1.05] text-gold-500 sm:text-5xl lg:text-6xl">
          💈Mais que um corte, sua identidade!
        </h1>

        <h2 className="mt-8 text-balance font-display text-4xl leading-[1.05] text-gold-500 sm:text-5xl lg:text-6xl">
          A cadeira reservada para você.
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-gold-100/75">
          Corte, barba e plano mensal na Magnus. Escolha o horário no site e
          confirme a conversa com o barbeiro no WhatsApp.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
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

        <dl className="mt-10 grid w-full max-w-md grid-cols-2 gap-5 border-t border-gold-500/20 pt-5">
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
    </section>
  );
}
