import { CrownMark } from "./crown-mark";

export function CrownRule({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const line = tone === "dark" ? "bg-gold-500/30" : "bg-gold-500/40";
  const mark = tone === "dark" ? "text-gold-500" : "text-gold-700";

  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-4 ${className ?? ""}`}
    >
      <span className={`h-px flex-1 ${line}`} />
      <CrownMark className={`h-5 w-5 ${mark}`} />
      <span className={`h-px flex-1 ${line}`} />
    </div>
  );
}
