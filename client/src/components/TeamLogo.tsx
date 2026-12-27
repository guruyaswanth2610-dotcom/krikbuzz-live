interface Props {
  short: string;
  name?: string;
  size?: 'sm' | 'md';
}

const TEAM_COLORS: Record<string, { bg: string; fg: string; accent: string }> = {
  // IPL & WPL
  MI: { bg: '#004BA0', fg: '#FFFFFF', accent: '#D1AB3E' },
  MIW: { bg: '#004BA0', fg: '#FFFFFF', accent: '#F472B6' },
  CSK: { bg: '#FDB913', fg: '#1E293B', accent: '#0081E9' },
  RCB: { bg: '#B91C1C', fg: '#FDE68A', accent: '#111827' },
  RCBW: { bg: '#BE123C', fg: '#FEF08A', accent: '#1F2937' },
  KKR: { bg: '#3B0764', fg: '#FACC15', accent: '#A855F7' },
  SRH: { bg: '#EA580C', fg: '#FFFFFF', accent: '#111827' },
  RR: { bg: '#DB2777', fg: '#FFFFFF', accent: '#1D4ED8' },
  DC: { bg: '#1D4ED8', fg: '#FFFFFF', accent: '#EF4444' },
  PBKS: { bg: '#DC2626', fg: '#FDE68A', accent: '#E2E8F0' },
  GT: { bg: '#1E293B', fg: '#FACC15', accent: '#38BDF8' },
  LSG: { bg: '#0EA5E9', fg: '#FFFFFF', accent: '#F97316' },
  DCW: { bg: '#1D4ED8', fg: '#FFFFFF', accent: '#F472B6' },
  UPW: { bg: '#7E22CE', fg: '#FDE047', accent: '#F59E0B' },
  GGW: { bg: '#D97706', fg: '#FFFFFF', accent: '#1D4ED8' },
  // KPL Demo
  MM: { bg: '#004BA0', fg: '#FFFFFF', accent: '#38BDF8' },
  BC: { bg: '#B91C1C', fg: '#FDE68A', accent: '#111827' },
  CK: { bg: '#F59E0B', fg: '#0F172A', accent: '#0284C7' },
  KK: { bg: '#4C1D95', fg: '#FDE047', accent: '#A855F7' },
  HS: { bg: '#EA580C', fg: '#FFFFFF', accent: '#0F172A' },
  // SA20 & SA20W
  SEC: { bg: '#F97316', fg: '#FFFFFF', accent: '#0F172A' },
  ECW: { bg: '#EA580C', fg: '#FFFFFF', accent: '#FDE047' },
  DSG: { bg: '#0284C7', fg: '#FFFFFF', accent: '#22C55E' },
  DSGW: { bg: '#0284C7', fg: '#FFFFFF', accent: '#F9A8D4' },
  MICT: { bg: '#0369A1', fg: '#FFFFFF', accent: '#FACC15' },
  CTW: { bg: '#0369A1', fg: '#FFFFFF', accent: '#5EEAD4' },
  PR: { bg: '#DB2777', fg: '#FFFFFF', accent: '#60A5FA' },
  PRW: { bg: '#BE185D', fg: '#FFFFFF', accent: '#93C5FD' },
  JSK: { bg: '#EAB308', fg: '#0F172A', accent: '#15803D' },
  JSKW: { bg: '#CA8A04', fg: '#FFFFFF', accent: '#4ADE80' },
  PC: { bg: '#1E40AF', fg: '#FFFFFF', accent: '#38BDF8' },
  PCW: { bg: '#1E3A8A', fg: '#FFFFFF', accent: '#F472B6' },
  // BBL & WBBL
  BH: { bg: '#0891B2', fg: '#FFFFFF', accent: '#FDE047' },
  BHW: { bg: '#0E7490', fg: '#FFFFFF', accent: '#FDE047' },
  SS: { bg: '#EC4899', fg: '#FFFFFF', accent: '#111827' },
  SSW: { bg: '#DB2777', fg: '#FFFFFF', accent: '#111827' },
  PS: { bg: '#EA580C', fg: '#FFFFFF', accent: '#111827' },
  PSW: { bg: '#C2410C', fg: '#FFFFFF', accent: '#FDE047' },
  AS: { bg: '#0284C7', fg: '#FFFFFF', accent: '#0F172A' },
  ASW: { bg: '#0369A1', fg: '#FFFFFF', accent: '#7DD3FC' },
  MS: { bg: '#16A34A', fg: '#FFFFFF', accent: '#111827' },
  MRW: { bg: '#DC2626', fg: '#FFFFFF', accent: '#111827' },
  HH: { bg: '#6D28D9', fg: '#FFFFFF', accent: '#F472B6' },
  HHW: { bg: '#7E22CE', fg: '#FFFFFF', accent: '#F9A8D4' },
  // MLC & WMLC
  WSH: { bg: '#DC2626', fg: '#FFFFFF', accent: '#1D4ED8' },
  WSHW: { bg: '#B91C1C', fg: '#FFFFFF', accent: '#60A5FA' },
  MINY: { bg: '#004BA0', fg: '#FFFFFF', accent: '#FACC15' },
  MINYW: { bg: '#1D4ED8', fg: '#FFFFFF', accent: '#F9A8D4' },
  SFU: { bg: '#EA580C', fg: '#FFFFFF', accent: '#FDE047' },
  SFUW: { bg: '#C2410C', fg: '#FFFFFF', accent: '#FDE047' },
  TSK: { bg: '#F59E0B', fg: '#0F172A', accent: '#1D4ED8' },
  TSKW: { bg: '#D97706', fg: '#FFFFFF', accent: '#60A5FA' },
  SEA: { bg: '#0D9488', fg: '#FFFFFF', accent: '#16A34A' },
  SEAW: { bg: '#0F766E', fg: '#FFFFFF', accent: '#86EFAC' },
  LAKR: { bg: '#4C1D95', fg: '#FACC15', accent: '#A855F7' },
  LAKRW: { bg: '#581C87', fg: '#FDE047', accent: '#E879F9' },
};

/**
 * Crisp inline SVG crest badge for franchise cricket teams.
 */
export function TeamLogo({ short, name, size = 'md' }: Props) {
  const key = short.toUpperCase();
  const c = TEAM_COLORS[key] || { bg: '#334155', fg: '#F8FAFC', accent: '#38BDF8' };
  const px = size === 'sm' ? 24 : 29;
  const label = key.replace(/W$/, '').slice(0, 4);

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 32 32"
      className={`team-crest-svg ${size}`}
      role="img"
      aria-label={`${name || short} logo`}
    >
      <circle cx="16" cy="16" r="14.5" fill={c.bg} stroke={c.accent} strokeWidth="2.2" />
      <path d="M5 20 Q16 26 27 20" fill="none" stroke={c.accent} strokeWidth="1.2" opacity="0.6" />
      <text
        x="16"
        y={label.length >= 4 ? '18.5' : '19.5'}
        textAnchor="middle"
        fill={c.fg}
        fontSize={label.length >= 4 ? '7.2' : label.length === 3 ? '8.6' : '10.2'}
        fontWeight="800"
        fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}
