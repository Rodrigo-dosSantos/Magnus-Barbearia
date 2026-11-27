import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";

  return (
    <div className={cn("max-w-2xl", className)}>
      <p
        className={cn(
          "text-[11px] font-semibold uppercase tracking-[0.35em]",
          dark ? "text-gold-500" : "text-gold-700",
        )}
      >
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-2 font-display text-3xl leading-tight sm:text-4xl",
          dark ? "text-gold-500" : "text-navy-900",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-3 text-base leading-relaxed",
            dark ? "text-gold-100/70" : "text-navy-900/70",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
