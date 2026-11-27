export function CrownMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 17l6 5 5-9 7 8 7-8 5 9 6-5-2 9H16l-2-9z"
        fill="currentColor"
      />
      <path
        d="M17 46V28l9 11 6-8 6 8 9-11v18"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 51h30"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
