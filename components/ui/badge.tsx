import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const tones = {
  accent: "bg-gold/15 text-gold ring-gold",
  solid: "bg-gold text-ink-950 ring-gold",
  muted: "bg-ink-900 text-parchment-100 ring-bronze-600",
  neutral: "bg-ink-900 text-parchment-400 ring-bronze-600/80",
} as const;

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: keyof typeof tones;
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
