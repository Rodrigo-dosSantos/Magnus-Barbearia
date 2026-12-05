import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-12 w-full rounded-xl border border-bronze-600/80 bg-ink-950 px-4 text-base text-parchment-100",
          "placeholder:text-parchment-400",
          "focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
          "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/30",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
