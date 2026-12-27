interface Props {
  showWordmark?: boolean;
  size?: number;
}

/**
 * Custom Krikbuzz Live emblem: stylized cricket ball with seam, emerald live arc,
 * and crisp broadcast lightning spark.
 */
export function AppLogo({ showWordmark = true, size = 32 }: Props) {
  return (
    <span className="app-logo-wrap">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="app-logo-svg"
        role="img"
        aria-label="Krikbuzz Live logo"
      >
        <defs>
          <linearGradient id="kb-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <radialGradient id="kb-ball" cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="45%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#991b1b" />
          </radialGradient>
          <linearGradient id="kb-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#kb-bg)" stroke="url(#kb-ring)" strokeWidth="2.6" />
        {/* Cricket ball */}
        <circle cx="32" cy="32" r="18" fill="url(#kb-ball)" />
        {/* Seam */}
        <path
          d="M21 18 C28 26 28 38 21 46"
          stroke="#fef2f2"
          strokeWidth="2.1"
          strokeDasharray="3.5 2.5"
          strokeLinecap="round"
          opacity="0.92"
        />
        <path
          d="M43 18 C36 26 36 38 43 46"
          stroke="#fef2f2"
          strokeWidth="2.1"
          strokeDasharray="3.5 2.5"
          strokeLinecap="round"
          opacity="0.92"
        />
        {/* Live lightning bolt / spark */}
        <path
          d="M34.5 19 L25.5 33.5 H32 L29.5 45 L38.5 30.5 H32 Z"
          fill="#fef08a"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Live emerald dot */}
        <circle cx="51" cy="13" r="5" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
      </svg>
      {showWordmark && (
        <span className="brand-name">
          Krikbuzz <span className="brand-accent">Live</span>
        </span>
      )}
    </span>
  );
}
