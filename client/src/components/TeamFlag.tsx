interface Props {
  code?: string | null;
  fallbackShort: string;
  size?: 'sm' | 'md';
  label?: string;
}

/**
 * Crisp inline SVG country flags for ICC teams (reliable across Windows/macOS/Linux/offline).
 * Falls back to a styled short-code badge for KPL franchise teams.
 */
export function TeamFlag({ code, fallbackShort, size = 'md', label }: Props) {
  const key = (code || '').toUpperCase();
  const w = size === 'sm' ? 24 : 28;
  const h = size === 'sm' ? 16 : 19;
  const title = label || key || fallbackShort;

  const wrap = (children: React.ReactNode) => (
    <svg
      width={w}
      height={h}
      viewBox="0 0 28 19"
      className={`team-flag-svg ${size}`}
      role="img"
      aria-label={`${title} flag`}
    >
      <title>{title}</title>
      <clipPath id={`flag-clip-${key}`}>
        <rect x="0" y="0" width="28" height="19" rx="3" />
      </clipPath>
      <g clipPath={`url(#flag-clip-${key})`}>{children}</g>
      <rect
        x="0.5"
        y="0.5"
        width="27"
        height="18"
        rx="2.5"
        fill="none"
        stroke="rgba(255,255,255,0.2)"
      />
    </svg>
  );

  switch (key) {
    case 'IND':
      return wrap(
        <>
          <rect width="28" height="6.34" y="0" fill="#FF9933" />
          <rect width="28" height="6.34" y="6.33" fill="#FFFFFF" />
          <rect width="28" height="6.34" y="12.66" fill="#138808" />
          <circle cx="14" cy="9.5" r="2.1" fill="none" stroke="#000080" strokeWidth="0.7" />
          <circle cx="14" cy="9.5" r="0.5" fill="#000080" />
        </>,
      );

    case 'AUS':
      return wrap(
        <>
          <rect width="28" height="19" fill="#00008B" />
          {/* Canton Union Jack */}
          <rect width="13" height="9.5" fill="#012169" />
          <path d="M0 0L13 9.5M13 0L0 9.5" stroke="#FFF" strokeWidth="1.8" />
          <path d="M0 0L13 9.5M13 0L0 9.5" stroke="#C8102E" strokeWidth="0.9" />
          <path d="M6.5 0V9.5M0 4.75H13" stroke="#FFF" strokeWidth="2.8" />
          <path d="M6.5 0V9.5M0 4.75H13" stroke="#C8102E" strokeWidth="1.4" />
          {/* Stars */}
          <circle cx="6.5" cy="14.5" r="1.5" fill="#FFF" />
          <circle cx="20.5" cy="4.2" r="0.9" fill="#FFF" />
          <circle cx="23.5" cy="8.2" r="0.9" fill="#FFF" />
          <circle cx="18.5" cy="9.5" r="0.9" fill="#FFF" />
          <circle cx="20.5" cy="14.2" r="0.9" fill="#FFF" />
        </>,
      );

    case 'ENG':
      return wrap(
        <>
          <rect width="28" height="19" fill="#FFFFFF" />
          <rect x="11.5" y="0" width="5" height="19" fill="#CF142B" />
          <rect x="0" y="7" width="28" height="5" fill="#CF142B" />
        </>,
      );

    case 'PAK':
      return wrap(
        <>
          <rect width="28" height="19" fill="#01411C" />
          <rect width="7" height="19" fill="#FFFFFF" />
          <circle cx="18.5" cy="9.5" r="4.6" fill="#FFFFFF" />
          <circle cx="20" cy="8.4" r="3.9" fill="#01411C" />
          <polygon points="21.5,5.5 22.1,7.1 23.8,7.1 22.4,8.1 22.9,9.6 21.5,8.6 20.1,9.6 20.6,8.1 19.2,7.1 20.9,7.1" fill="#FFFFFF" transform="scale(0.65) translate(11.5, 2.2)" />
        </>,
      );

    case 'NZ':
      return wrap(
        <>
          <rect width="28" height="19" fill="#00247D" />
          {/* Canton Union Jack */}
          <rect width="13" height="9.5" fill="#012169" />
          <path d="M0 0L13 9.5M13 0L0 9.5" stroke="#FFF" strokeWidth="1.8" />
          <path d="M0 0L13 9.5M13 0L0 9.5" stroke="#C8102E" strokeWidth="0.9" />
          <path d="M6.5 0V9.5M0 4.75H13" stroke="#FFF" strokeWidth="2.8" />
          <path d="M6.5 0V9.5M0 4.75H13" stroke="#C8102E" strokeWidth="1.4" />
          {/* Southern Cross (Red with white rim) */}
          <circle cx="21" cy="4.2" r="1.15" fill="#FFF" />
          <circle cx="21" cy="4.2" r="0.7" fill="#CC142B" />
          <circle cx="24" cy="8.2" r="1.15" fill="#FFF" />
          <circle cx="24" cy="8.2" r="0.7" fill="#CC142B" />
          <circle cx="18.2" cy="9" r="1.15" fill="#FFF" />
          <circle cx="18.2" cy="9" r="0.7" fill="#CC142B" />
          <circle cx="21" cy="14.5" r="1.25" fill="#FFF" />
          <circle cx="21" cy="14.5" r="0.8" fill="#CC142B" />
        </>,
      );

    case 'SA':
      return wrap(
        <>
          <rect width="28" height="9.5" y="0" fill="#E03C31" />
          <rect width="28" height="9.5" y="9.5" fill="#001489" />
          <polygon points="0,0 13.5,9.5 0,19" fill="#000000" />
          <path d="M0,0 L12,9.5 L28,9.5" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,19 L12,9.5" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,0 L12,9.5 L28,9.5 M0,19 L12,9.5" fill="none" stroke="#007749" strokeWidth="3.8" />
          <polygon points="0,2.8 9.2,9.5 0,16.2" fill="#FFB81C" />
          <polygon points="0,4.8 6.5,9.5 0,14.2" fill="#000000" />
        </>,
      );

    case 'SL':
      return wrap(
        <>
          <rect width="28" height="19" fill="#FFBE29" />
          <rect x="2" y="2" width="4" height="15" fill="#00534E" />
          <rect x="6" y="2" width="4" height="15" fill="#EB7400" />
          <rect x="11.5" y="2" width="14.5" height="15" fill="#8D153A" />
          <circle cx="18.7" cy="9.5" r="3.4" fill="#FFBE29" opacity="0.9" />
          <rect x="17.2" y="8" width="3" height="3" fill="#8D153A" />
        </>,
      );

    case 'WI':
      return wrap(
        <>
          <rect width="28" height="19" fill="#7B0041" />
          <circle cx="14" cy="9.5" r="5.5" fill="#FCD116" opacity="0.92" />
          <path d="M9.5 13 C11.5 10.5 16.5 10.5 18.5 13" stroke="#009B3A" strokeWidth="1.6" fill="none" />
          <line x1="14" y1="6" x2="14" y2="12" stroke="#7B0041" strokeWidth="1.4" />
          <circle cx="14" cy="6" r="1.4" fill="#009B3A" />
        </>,
      );

    case 'BAN':
      return wrap(
        <>
          <rect width="28" height="19" fill="#006A4E" />
          <circle cx="12.5" cy="9.5" r="4.8" fill="#F42A41" />
        </>,
      );

    case 'AFG':
      return wrap(
        <>
          <rect width="9.33" height="19" x="0" fill="#000000" />
          <rect width="9.34" height="19" x="9.33" fill="#D32011" />
          <rect width="9.33" height="19" x="18.67" fill="#007A36" />
          <circle cx="14" cy="9.5" r="2.2" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        </>,
      );

    default:
      return (
        <span className={`team-badge ${size === 'sm' ? 'sm' : ''}`}>
          {fallbackShort}
        </span>
      );
  }
}
