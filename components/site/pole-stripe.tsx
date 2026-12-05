export function PoleStripe({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, #AE7C3B 0 6px, #040200 6px 12px, #654421 12px 15px, #040200 15px 21px)",
      }}
    />
  );
}
