/** The mark: a sun coming up over a horizon that's also a tick. The day the offer comes. */
export function Mark({ size = 30, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`mark ${className}`} width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <defs>
        <linearGradient id="od-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC24B" />
          <stop offset="1" stopColor="#FF8A3D" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" className="mark-bg" />
      <g className="mark-rays" stroke="#FFC24B" strokeWidth="2.2" strokeLinecap="round">
        <path d="M20 6.5v3.2M9.2 11.2l2.3 2.3M30.8 11.2l-2.3 2.3M5.8 21.5h3M31.2 21.5h3" />
      </g>
      <path d="M11.5 24a8.5 8.5 0 0 1 17 0z" fill="url(#od-sun)" />
      <path d="M6 27.5h9.5l3.5 4 9-9.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mark-tick" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      offer<em>day</em>
    </span>
  );
}
