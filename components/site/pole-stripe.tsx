export function PoleStripe({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, #D2A959 0 6px, #0C2840 6px 12px, #94C73E 12px 15px, #0C2840 15px 21px)",
      }}
    />
  );
}
