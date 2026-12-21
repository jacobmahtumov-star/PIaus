interface PlausLogoProps {
  size?: number;
  accentColor?: string;
  className?: string;
}

// Sculpted Plaus emblem: two embracing resonance arcs orbiting a warm luminous core.
export function PlausLogo({
  size = 28,
  accentColor = '#E8A054',
  className = '',
}: PlausLogoProps) {
  const gradId = `plaus-arc-${accentColor.replace('#', '')}`;
  const coreId = `plaus-core-${accentColor.replace('#', '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="14" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F2EC" />
          <stop offset="55%" stopColor={accentColor} />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0.82" />
        </linearGradient>
        <radialGradient id={coreId} cx="38%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#F5F2EC" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0.7" />
        </radialGradient>
      </defs>

      <rect width="64" height="64" rx="19" fill="#131317" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="18"
        stroke="rgba(245,242,236,0.14)"
        strokeWidth="1.25"
      />

      {/* Outer embracing harmonic arcs symbolizing connected people & listening voice */}
      <path
        d="M15.5 32C15.5 22.8873 22.8873 15.5 32 15.5C38.65 15.5 44.38 19.44 47 25.12"
        stroke="#F5F2EC"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M48.5 32C48.5 41.1127 41.1127 48.5 32 48.5C25.35 48.5 19.62 44.56 17 38.88"
        stroke={`url(#${gradId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      {/* Fine inner resonance ring */}
      <circle
        cx="32"
        cy="32"
        r="10.8"
        stroke={accentColor}
        strokeWidth="1.2"
        strokeOpacity="0.48"
      />

      {/* Center human pulse */}
      <circle cx="32" cy="32" r="5.6" fill={`url(#${coreId})`} />
    </svg>
  );
}
