import Link from "next/link";
import { CrownMark } from "./crown-mark";

const links = [
  { href: "#servicos", label: "Serviços" },
  { href: "#plano", label: "Plano mensal" },
  { href: "#onde-estamos", label: "Onde estamos" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-950/10 bg-gold backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <CrownMark className="h-9 w-9 text-gold" />
          <span className="leading-none">
            <span className="block font-display text-lg tracking-[0.08em] text-ink-950">
              MAGNUS
            </span>
            <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.4em] text-ink-950/70">
              Barbearia
            </span>
          </span>
        </Link>

        <nav
          className="hidden items-center gap-6 text-sm font-medium text-ink-950/70 md:flex"
          aria-label="Seções do site"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded transition hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <details className="relative md:hidden">
            <summary className="flex h-11 cursor-pointer list-none items-center rounded-full border border-bronze-600/80 px-4 text-sm font-semibold text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <nav
              className="absolute right-0 z-50 mt-2 flex w-52 flex-col rounded-2xl border border-bronze-700/70 bg-ink-900 p-2 shadow-xl"
              aria-label="Seções do site"
            >
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-parchment-100 transition hover:bg-gold/10 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
