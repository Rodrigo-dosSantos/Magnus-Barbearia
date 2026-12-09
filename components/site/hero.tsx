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
    <section className="relative overflow-hidden bg-gold">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 18%, rgba(174,124,59,0.20), transparent 42%), radial-gradient(circle at 82% 80%, rgba(101,68,33,0.16), transparent 36%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(236,224,204,0.9) 0.5px, transparent 0.5px)",
          backgroundSize: "5px 5px",
        }}
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 py-16 text-center sm:py-20">
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
          <PoleStripe className="h-2 w-24 rounded-full" />
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.35em] text-ink-950">
            Caxias do Sul · Cidade Nova
          </p>
        </div>

        <div className="relative mt-8 w-full max-w-[300px] sm:max-w-[340px]">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-t-[10rem] border border-ink-950/20"
          />
          <div className="relative overflow-hidden rounded-t-[9rem] border border-ink-950/20 bg-ink-950">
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

        <h1 className="mt-8 text-balance font-display text-4xl leading-[1.05] text-ink-950 sm:text-5xl lg:text-6xl">
          Mais que um corte, sua identidade!
        </h1>

        <p className="mt-8 text-balance font-display text-4xl leading-[1.05] text-ink-950 sm:text-5xl lg:text-6xl">
          A cadeira reservada para você.
        </p>

        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-950/70">
          Corte, barba e plano mensal na Magnus.
          <br />
          Escolha o seu horário.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/agendar"
            className="inline-flex h-14 items-center justify-center rounded-full bg-gold-gradient px-8 text-base font-semibold text-ink-950 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Agendar horário
          </Link>
          <a
            href="#servicos"
            className="inline-flex h-14 items-center justify-center rounded-full border border-ink-950/20 px-8 text-base font-semibold text-bronze-700 transition hover:bg-ink-950/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Ver serviços
          </a>
        </div>

        <dl className="mt-10 grid w-full max-w-md grid-cols-2 gap-5 border-t border-gold/50 pt-5">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-ink-950">
              Endereço
            </dt>
            <dd className="mt-1 text-sm text-ink-950/90">{street}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-ink-950">
              Funcionamento
            </dt>
            <dd className="mt-1 text-sm text-ink-950/90">
              {openDaysLabel(hours)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
