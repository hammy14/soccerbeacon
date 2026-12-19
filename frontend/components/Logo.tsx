interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  variant?: 'full' | 'icon';
  theme?: 'dark' | 'light';
}

export default function Logo({
  className = '',
  width,
  height,
  variant = 'full',
  theme = 'light',
}: LogoProps) {
  const textColor = theme === 'dark' ? '#ffffff' : '#1a1a2e';
  const accentColor = '#facc15';
  const beaconColor = '#2563eb';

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
        {/* Beacon tower */}
        <path d="M22 65 L26 22 L34 22 L38 65Z" fill={beaconColor} />
        <rect x="20" y="62" width="20" height="4" rx="1" fill={beaconColor} opacity="0.8" />

        {/* Beacon lamp housing */}
        <rect x="23" y="18" width="14" height="8" rx="2" fill={beaconColor} />
        <rect x="25" y="19" width="10" height="6" rx="1" fill={accentColor} opacity="0.4" />

        {/* Soccer ball in lamp */}
        <circle cx="30" cy="22" r="4" fill="white" />
        <path d="M30 18.5 L31.8 20.5 L31 22.8 L29 22.8 L28.2 20.5Z" fill="#1a1a2e" opacity="0.25" />

        {/* Light rays */}
        <line x1="30" y1="14" x2="30" y2="4" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
        <line x1="30" y1="14" x2="16" y2="6" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <line x1="30" y1="14" x2="44" y2="6" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <line x1="30" y1="16" x2="10" y2="12" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
        <line x1="30" y1="16" x2="50" y2="12" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />

        {/* Glow */}
        <circle cx="30" cy="14" r="8" fill={accentColor} opacity="0.15" />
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
      {/* Beacon tower */}
      <path d="M22 65 L26 22 L34 22 L38 65Z" fill={beaconColor} />
      <rect x="20" y="62" width="20" height="4" rx="1" fill={beaconColor} opacity="0.8" />

      {/* Beacon lamp housing */}
      <rect x="23" y="18" width="14" height="8" rx="2" fill={beaconColor} />
      <rect x="25" y="19" width="10" height="6" rx="1" fill={accentColor} opacity="0.4" />

      {/* Soccer ball in lamp */}
      <circle cx="30" cy="22" r="4" fill="white" />
      <path d="M30 18.5 L31.8 20.5 L31 22.8 L29 22.8 L28.2 20.5Z" fill="#1a1a2e" opacity="0.25" />

      {/* Light rays */}
      <line x1="30" y1="14" x2="30" y2="4" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
      <line x1="30" y1="14" x2="16" y2="6" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <line x1="30" y1="14" x2="44" y2="6" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      <line x1="30" y1="16" x2="10" y2="12" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      <line x1="30" y1="16" x2="50" y2="12" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />

      {/* Glow */}
      <circle cx="30" cy="14" r="8" fill={accentColor} opacity="0.15" />

      {/* Text: SOCCER */}
      <text
        x="65"
        y="35"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="28"
        fontWeight="800"
        fill={textColor}
        letterSpacing="1"
      >
        SOCCER
      </text>

      {/* Text: BEACON */}
      <text
        x="65"
        y="60"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="28"
        fontWeight="300"
        fill={accentColor}
        letterSpacing="2"
      >
        BEACON
      </text>
    </svg>
  );
}
