interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  variant?: 'full' | 'icon';
  theme?: 'dark' | 'light';
}

// Beacon mark — reused by both variants. Yellow is reserved for the beacon
// *light* (rays + glow); the tower/lamp use the brand blue, which keeps the
// mark legible on any background.
function BeaconMark({ beacon, beaconDark }: { beacon: string; beaconDark: string }) {
  return (
    <>
      {/* tower */}
      <path d="M21 65 L25.5 20 L34.5 20 L39 65Z" fill={beacon} />
      <rect x="19" y="62" width="22" height="4" rx="1" fill={beaconDark} />
      {/* lamp housing */}
      <rect x="22" y="15" width="16" height="9" rx="2" fill={beaconDark} />
      {/* soccer ball (enlarged for legibility) */}
      <circle cx="30" cy="19.5" r="5.5" fill="#ffffff" stroke="#1a1a2e" strokeWidth="0.6" />
      <path d="M30 15.5 l2.6 1.9 -1 3.1 -3.2 0 -1 -3.1Z" fill="#1a1a2e" opacity="0.85" />
      {/* light = yellow only, 3 clean rays + glow */}
      <line x1="30" y1="10" x2="30" y2="2" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
      <line x1="27" y1="10.5" x2="19" y2="4" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      <line x1="33" y1="10.5" x2="41" y2="4" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      <circle cx="30" cy="11" r="9" fill="#facc15" opacity="0.18" />
    </>
  );
}

export default function Logo({
  className = '',
  width,
  height,
  variant = 'full',
  theme = 'light',
}: LogoProps) {
  const isDark = theme === 'dark';
  const textColor = isDark ? '#ffffff' : '#1a1a2e';
  const beacon = isDark ? '#3b82f6' : '#2563eb';
  const beaconDark = isDark ? '#60a5fa' : '#1e40af';
  // "BEACON" in brand blue reads on both light and dark (fixes the old
  // yellow-on-white contrast problem).
  const beaconWord = isDark ? '#60a5fa' : '#2563eb';

  if (variant === 'icon') {
    const w = width || 40;
    const h = height || 40;
    return (
      <svg
        className={className}
        width={w}
        height={h}
        viewBox="0 0 60 70"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Soccer Beacon logo"
        role="img"
      >
        <BeaconMark beacon={beacon} beaconDark={beaconDark} />
      </svg>
    );
  }

  const w = width || 220;
  const h = height || 50;

  return (
    <svg
      className={className}
      width={w}
      height={h}
      viewBox="0 0 320 70"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Soccer Beacon logo"
      role="img"
    >
      <BeaconMark beacon={beacon} beaconDark={beaconDark} />

      {/* Wordmark — consistent weight, theme-aware, legible two-tone */}
      <text
        x="66"
        y="38"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="27"
        fontWeight="800"
        fill={textColor}
        letterSpacing="0.5"
      >
        SOCCER
      </text>
      <text
        x="66"
        y="60"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="27"
        fontWeight="800"
        fill={beaconWord}
        letterSpacing="0.5"
      >
        BEACON
      </text>
    </svg>
  );
}
