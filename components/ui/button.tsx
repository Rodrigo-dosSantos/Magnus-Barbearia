import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-gold-gradient text-ink-950 hover:brightness-105",
  secondary: "border border-gold/40 bg-ink-900 text-gold hover:border-gold/70 hover:bg-ink-950",
  ghost: "bg-transparent text-parchment-100 hover:bg-gold/10",
  danger: "bg-danger text-ink-950 hover:brightness-110",
} as const;

const sizes = {
  sm: "h-11 px-4 text-sm",
  md: "h-12 px-6 text-base",
  lg: "h-14 px-8 text-lg",
} as const;

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
