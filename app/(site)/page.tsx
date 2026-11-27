import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="bg-navy-gradient">
      <section className="mx-auto flex min-h-dvh max-w-6xl flex-col items-center justify-center gap-10 px-6 py-16 text-center">
        <Image
          src="/brand/logo.png"
          alt="Logo Magnus Barbearia: águia coroada em dourado"
          width={220}
          height={330}
          priority
          className="h-auto w-36 rounded-2xl sm:w-48"
        />
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold-500/80">
            Caxias do Sul
          </p>
          <h1 className="font-display text-4xl leading-tight text-gold-500 sm:text-6xl">
            Magnus Barbearia
          </h1>
          <p className="mx-auto max-w-md text-balance text-lg text-gold-100/80">
            Corte, barba e cuidado de rei. Escolha seu horário e fale direto com
            o barbeiro.
          </p>
        </div>
        <Link
          href="/agendar"
          className="inline-flex h-14 items-center justify-center rounded-full bg-green-gradient px-10 text-lg font-semibold text-navy-900 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
        >
          Agendar horário
        </Link>
      </section>
    </main>
  );
}
