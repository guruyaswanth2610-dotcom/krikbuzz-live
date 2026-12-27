interface Props {
  code: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp inline SVG emblem logos for global T20 leagues (Men & Women), ICC & KPL.
 * Zero external CDN dependencies — works offline & across every OS.
 */
export function LeagueLogo({ code, size = 'md' }: Props) {
  const key = code.toUpperCase();
  const px = size === 'sm' ? 28 : size === 'lg' ? 48 : 36;

  const palettes: Record<
    string,
    { bg1: string; bg2: string; ring: string; text: string; label: string; isWomen?: boolean }
  > = {
    IPL: { bg1: '#1d4ed8', bg2: '#0f172a', ring: '#fbbf24', text: '#fff', label: 'IPL' },
    WPL: { bg1: '#db2777', bg2: '#4c1d95', ring: '#f9a8d4', text: '#fff', label: 'WPL', isWomen: true },
    SA20: { bg1: '#059669', bg2: '#064e3b', ring: '#facc15', text: '#fff', label: 'SA20' },
    SA20W: { bg1: '#0d9488', bg2: '#115e59', ring: '#fde047', text: '#fff', label: 'SA20', isWomen: true },
    BBL: { bg1: '#ea580c', bg2: '#111827', ring: '#fde047', text: '#fff', label: 'BBL' },
    WBBL: { bg1: '#f59e0b', bg2: '#7c2d12', ring: '#fef08a', text: '#fff', label: 'WBBL', isWomen: true },
    MLC: { bg1: '#6d28d9', bg2: '#1e1b4b', ring: '#38bdf8', text: '#fff', label: 'MLC' },
    WMLC: { bg1: '#a21caf', bg2: '#3b0764', ring: '#f0abfc', text: '#fff', label: 'MLC', isWomen: true },
    ICC: { bg1: '#0284c7', bg2: '#0f172a', ring: '#7dd3fc', text: '#fff', label: 'ICC' },
    KPL: { bg1: '#10b981', bg2: '#0b1324', ring: '#6ee7b7', text: '#fff', label: 'KPL' },
  };

  const p = palettes[key] || {
    bg1: '#334155',
    bg2: '#0f172a',
    ring: '#94a3b8',
    text: '#fff',
    label: key.slice(0, 4),
  };

  const gradId = `lg-grad-${key}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 48 48"
      className={`league-logo-svg ${size}`}
      role="img"
      aria-label={`${key} league logo`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.bg1} />
          <stop offset="100%" stopColor={p.bg2} />
        </linearGradient>
      </defs>
      {/* Shield Emblem */}
      <path
        d="M24 3 L42 10 V24 C42 35 34 42 24 45 C14 42 6 35 6 24 V10 Z"
        fill={`url(#${gradId})`}
        stroke={p.ring}
        strokeWidth="2.2"
      />
      {/* Top Crown / Star Accent */}
      {p.isWomen ? (
        <polygon
          points="24,8 25.6,12 29.8,12 26.4,14.3 27.6,18 24,15.8 20.4,18 21.6,14.3 18.2,12 22.4,12"
          fill={p.ring}
          transform="translate(0, 0.5) scale(0.9)"
          style={{ transformOrigin: '24px 13px' }}
        />
      ) : (
        <path
          d="M17 15 L20 10 L24 14 L28 10 L31 15 Z"
          fill={p.ring}
          opacity="0.95"
        />
      )}
      {/* League Text */}
      <text
        x="24"
        y={p.isWomen ? '30' : '31'}
        textAnchor="middle"
        fill={p.text}
        fontSize={p.label.length >= 4 ? '10.2' : '12.5'}
        fontWeight="800"
        fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
        letterSpacing="-0.3"
      >
        {p.label}
      </text>
      {p.isWomen && (
        <text
          x="24"
          y="39"
          textAnchor="middle"
          fill={p.ring}
          fontSize="6.5"
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="0.8"
        >
          WOMEN
        </text>
      )}
    </svg>
  );
}
