import Link from "next/link";
import { formatPhoneBR } from "@/lib/phone";
import type { Settings } from "@/lib/settings";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { CrownMark } from "./crown-mark";
import { PoleStripe } from "./pole-stripe";

export function SiteFooter({ settings }: { settings: Settings }) {
  return (
    <footer className="bg-navy-900 text-gold-100/70">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <CrownMark className="h-10 w-10 text-gold-500" />
              <div>
                <p className="font-display text-xl tracking-[0.08em] text-gold-500">
                  MAGNUS
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.4em] text-gold-100/75">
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
                className="underline decoration-gold-500/40 underline-offset-4 hover:text-gold-500"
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
            <Link href="/agendar" className="hover:text-gold-500">
              Agendar horário
            </Link>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold-500"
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
              className="hover:text-gold-500"
            >
              WhatsApp
            </a>
            <Link href="/login" className="hover:text-gold-500">
              Área da equipe
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-gold-500/20 pt-4 text-xs text-gold-100/75 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Magnus Barbearia</p>
          <p>Caxias do Sul — RS</p>
        </div>
      </div>
    </footer>
  );
}
