import { CrownMark } from "./crown-mark";

export function CrownRule({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-4 ${className ?? ""}`}
    >
      <span className="h-px flex-1 bg-gold/40" />
      <CrownMark className="h-5 w-5 text-gold" />
      <span className="h-px flex-1 bg-gold/40" />
    </div>
  );
}
