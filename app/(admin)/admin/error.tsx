"use client";

import Link from "next/link";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const forbidden = /apenas o dono|acesso restrito/i.test(error.message);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-bronze-700/70 bg-ink-900 p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
        {forbidden ? "Acesso restrito" : "Algo deu errado"}
      </p>
      <h1 className="mt-2 font-display text-3xl text-parchment-100">
        {forbidden ? "Esta área é do dono" : "Não foi possível abrir a página"}
      </h1>
      <p className="mt-3 text-parchment-400">
        {forbidden
          ? "Seu login de barbeiro acessa apenas a própria agenda e os próprios agendamentos."
          : "Recarregue a página. Se o problema continuar, avise o responsável pelo sistema."}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        {forbidden ? (
          <Link
            href="/admin/agenda"
            className="inline-flex h-12 items-center rounded-full border border-gold/40 bg-ink-900 px-6 text-sm font-semibold text-gold"
          >
            Ir para minha agenda
          </Link>
        ) : (
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-12 items-center rounded-full border border-gold/40 bg-ink-900 px-6 text-sm font-semibold text-gold"
          >
            Tentar de novo
          </button>
        )}
        <Link
          href="/admin"
          className="inline-flex h-12 items-center rounded-full px-4 text-sm font-semibold text-parchment-400 underline"
        >
          Voltar ao painel
        </Link>
      </div>
    </div>
  );
}
