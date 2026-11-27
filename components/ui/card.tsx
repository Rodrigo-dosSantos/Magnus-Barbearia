import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-navy-900/10 bg-white p-6 shadow-[0_18px_40px_-30px_rgba(12,40,64,0.45)]",
        className,
      )}
      {...props}
    />
  );
}
