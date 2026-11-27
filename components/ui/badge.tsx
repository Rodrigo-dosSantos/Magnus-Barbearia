import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const tones = {
  gold: "bg-gold-100 text-navy-900 ring-gold-500/40",
  green: "bg-green-500/15 text-green-600 ring-green-500/40",
  navy: "bg-navy-900 text-gold-500 ring-navy-900/20",
  neutral: "bg-white text-navy-900/70 ring-navy-900/15",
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
