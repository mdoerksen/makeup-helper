export function HeartFrame({ size = 58 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 100 95"
      width={size}
      height={size}
      className="absolute pointer-events-none select-none"
      style={{
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        overflow: "visible",
      }}
      aria-hidden
    >
      <defs>
        <filter id="heart-glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Outer glow */}
      <path
        d="M50 82 C10 60 0 35 8 20 C16 6 32 6 42 18 C46 23 50 28 50 28 C50 28 54 23 58 18 C68 6 84 6 92 20 C100 35 90 60 50 82Z"
        fill="none"
        stroke="rgba(244,114,182,0.3)"
        strokeWidth="6"
        filter="url(#heart-glow)"
      />
      {/* Main stroke */}
      <path
        d="M50 82 C10 60 0 35 8 20 C16 6 32 6 42 18 C46 23 50 28 50 28 C50 28 54 23 58 18 C68 6 84 6 92 20 C100 35 90 60 50 82Z"
        fill="none"
        stroke="rgba(244, 142, 195, 0.85)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Small sparkle dots
      <circle cx="15" cy="18" r="1.5" fill="rgba(244,114,182,0.6)" />
      <circle cx="85" cy="18" r="1.5" fill="rgba(244,114,182,0.6)" />
      <circle cx="50" cy="88" r="1.5" fill="rgba(57,197,187,0.6)" />
      <circle cx="5"  cy="42" r="1"   fill="rgba(244,114,182,0.4)" />
      <circle cx="95" cy="42" r="1"   fill="rgba(244,114,182,0.4)" /> */}
    </svg>
  );
}
