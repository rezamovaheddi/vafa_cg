export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 76 64"
      className={className}
      fill="currentColor"
    >
      <path d="M17 11h20v1.5l-4 .6q-3 .5-2 3.5L41 40l10-24q1-3-7-3.5V11h16v1.5q-5 0-7 5L39 49h-1.6L23 16q-1-3-6-3.5z" />
      {[false, true].map((flip) => (
        <g
          key={String(flip)}
          transform={flip ? "translate(76) scale(-1 1)" : undefined}
        >
          <path
            d="M42 59C13 53 4 35 13 13"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path d="M12 17Q9 11 17 4q0 7-5 13M10 25Q4 21 6 13q5 5 4 12M10 28q2-9 8-11-1 6-8 11M11 35Q3 33 2 24q6 4 9 11M12 36q-1-8 5-12 0 7-5 12M16 44Q6 42 3 35q8 2 13 9M17 44q-5-7 1-13 2 8-1 13M24 50q-10 1-15-5 8-1 15 5M24 50q-6-5-3-12 4 4 3 12M32 55q-7 4-15-1 7-2 15 1M32 55q-6-3-6-11 6 3 6 11" />
        </g>
      ))}
    </svg>
  );
}
export function Flourish() {
  return (
    <svg
      aria-hidden
      width="62"
      height="32"
      viewBox="0 0 62 32"
      fill="currentColor"
    >
      <path d="M31 28C28 19 24 12 31 1c7 11 3 18 0 27" />
      {[false, true].map((flip) => (
        <path
          key={String(flip)}
          transform={flip ? "translate(62) scale(-1 1)" : undefined}
          d="M29 28C20 22 17 19 15 9c9 2 12 10 14 19M28 29C15 29 9 27 3 20c9-1 16 3 25 9"
        />
      ))}
    </svg>
  );
}
