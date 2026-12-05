import Link from "next/link";
import { formatPhoneBR } from "@/lib/phone";
import type { Settings } from "@/lib/settings";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { CrownMark } from "./crown-mark";
import { PoleStripe } from "./pole-stripe";

export function SiteFooter({ settings }: { settings: Settings }) {
  return (
    <footer className="bg-ink-900 text-parchment-400">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <CrownMark className="h-10 w-10 text-gold" />
              <div>
                <p className="font-display text-xl tracking-[0.08em] text-gold">
                  MAGNUS
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.4em] text-parchment-400">
                  Barbearia
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed">
              {settings.addressLine}
            </p>
            <p className="mt-2 text-sm">
              <a
                href={`tel:${settings.shopWhatsappE164}`}
                className="underline decoration-gold/60 underline-offset-4 hover:text-gold"
              >
                {formatPhoneBR(settings.shopWhatsappE164)}
              </a>
            </p>
            <PoleStripe className="mt-5 h-1.5 w-28 rounded-full" />
          </div>

          <nav
            className="flex flex-col gap-2 text-sm"
            aria-label="Links do rodapé"
          >
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold"
            >
              Instagram
            </a>
            <a
              href={buildWhatsAppUrl(
                settings.shopWhatsappE164,
                "Olá! Gostaria de falar com a Magnus.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold"
            >
              WhatsApp
            </a>
            <Link href="/login" className="hover:text-gold">
              Área da equipe
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-gold/50 pt-4 text-xs text-parchment-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Magnus Barbearia</p>
          <p>Caxias do Sul — RS</p>
        </div>
      </div>
    </footer>
  );
}
