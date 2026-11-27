"use client";

import { useState } from "react";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="rounded-lg bg-navy-900 px-3 py-2 text-xs font-semibold text-gold-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
    >
      {copied ? "Copiado!" : "Copiar"}
    </button>
  );
}
