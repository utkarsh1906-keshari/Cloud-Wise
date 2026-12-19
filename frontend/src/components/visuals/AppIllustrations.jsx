/**
 * Original technical-blueprint SVG illustrations for CloudWise.
 *
 * Shared visual grammar:
 *  - 1.5px stroke weight, rounded joins/caps
 *  - #18181B (customer / hardware / structure)
 *  - #0F766E (cloud provider / active flow / accent)
 *  - #F0FDFA / #F4F4F5 soft flat blueprint fills (no gradients)
 */

export function AppIllustration({ id, active = false, className = 'w-20 h-14' }) {
  const accent = active ? '#0F766E' : '#52525B';
  const accentFill = active ? '#CCFBF1' : '#F4F4F5';
  const ink = '#18181B';
  const muted = '#A1A1AA';

  switch (id) {
    case 'college-erp':
      return (
        <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="45" width="76" height="4" rx="1" fill="#F4F4F5" stroke={muted} strokeWidth="1" />
          {/* Campus building pediment */}
          <path d="M18 22L44 10L70 22H18Z" fill={accentFill} stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="22" y="22" width="44" height="23" rx="1.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
          {/* Pillars / student schedule grid */}
          <rect x="27" y="27" width="8" height="10" rx="1" fill={accentFill} stroke={accent} strokeWidth="1.2" />
          <rect x="40" y="27" width="8" height="18" rx="1" fill="#F4F4F5" stroke={ink} strokeWidth="1.2" />
          <rect x="53" y="27" width="8" height="10" rx="1" fill={accentFill} stroke={accent} strokeWidth="1.2" />
          {/* Exam spike dot */}
          <path d="M62 12L66 8L71 13L76 6" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="76" cy="6" r="2.2" fill={accent} />
        </svg>
      );

    case 'ecommerce':
      return (
        <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
          {/* Shopping bag silhouette */}
          <rect x="16" y="19" width="32" height="29" rx="3" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
          <path d="M25 20V14.5C25 10.9 28.1 8 32 8C35.9 8 39 10.9 39 14.5V20" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="22" y1="27" x2="42" y2="27" stroke={muted} strokeWidth="1.2" strokeLinecap="round" />
          <rect x="22" y="32" width="12" height="8" rx="1.5" fill={accentFill} stroke={accent} strokeWidth="1.2" />
          {/* Flash sale mini spark */}
          <rect x="54" y="16" width="26" height="26" rx="3" fill="#FAFAFA" stroke={muted} strokeWidth="1.2" />
          <path d="M58 36H62V30H66V33H70V21H74V36" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="72" cy="21" r="2" fill={accent} />
        </svg>
      );

    case 'food-delivery':
      return (
        <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
          {/* Baseline */}
          <line x1="8" y1="44" x2="80" y2="44" stroke={muted} strokeWidth="1.2" strokeLinecap="round" />
          {/* Lunch & dinner twin demand wave */}
          <path
            d="M10 42C16 42 20 39 24 27C27 18 32 18 35 27C39 38 44 39 49 34C54 29 58 12 63 12C68 12 71 28 78 40"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="29.5" cy="20" r="3" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
          <circle cx="63" cy="12" r="3.5" fill={accentFill} stroke={accent} strokeWidth="1.5" />
          <text x="29.5" y="12" textAnchor="middle" fill={muted} fontSize="6.5" fontFamily="JetBrains Mono, monospace">12P</text>
          <text x="63" y="49" textAnchor="middle" fill={muted} fontSize="6.5" fontFamily="JetBrains Mono, monospace">8P</text>
        </svg>
      );

    case 'small-business':
      return (
        <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
          {/* App browser window */}
          <rect x="14" y="11" width="60" height="36" rx="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
          <line x1="14" y1="20" x2="74" y2="20" stroke="#E4E4E7" strokeWidth="1.5" />
          <circle cx="21" cy="15.5" r="1.5" fill={muted} />
          <circle cx="26.5" cy="15.5" r="1.5" fill={muted} />
          <circle cx="32" cy="15.5" r="1.5" fill={accent} />
          {/* Team seat dots + steady line */}
          <circle cx="27" cy="30" r="3.5" fill={accentFill} stroke={accent} strokeWidth="1.3" />
          <circle cx="39" cy="30" r="3.5" fill={accentFill} stroke={accent} strokeWidth="1.3" />
          <circle cx="51" cy="30" r="3.5" fill="#F4F4F5" stroke={ink} strokeWidth="1.3" />
          <line x1="23" y1="39" x2="64" y2="39" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 3" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 88 56" fill="none" className={className} aria-hidden="true">
          {/* Custom sliders grid */}
          <rect x="14" y="10" width="60" height="36" rx="4" fill="#FAFAFA" stroke={muted} strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="24" y1="20" x2="64" y2="20" stroke="#D4D4D8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="38" cy="20" r="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
          <line x1="24" y1="29" x2="64" y2="29" stroke="#D4D4D8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="54" cy="29" r="4" fill={accentFill} stroke={accent} strokeWidth="1.5" />
          <line x1="24" y1="38" x2="64" y2="38" stroke="#D4D4D8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="44" cy="38" r="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.5" />
        </svg>
      );
  }
}

export function RequirementMiniDiagram({ kind, active = false }) {
  const accent = active ? '#0F766E' : '#71717A';
  const fill = active ? '#CCFBF1' : '#F4F4F5';
  const ink = '#18181B';

  if (kind === 'os') {
    return (
      <svg viewBox="0 0 48 36" fill="none" className="w-12 h-9 shrink-0" aria-hidden="true">
        <rect x="4" y="5" width="40" height="26" rx="3" fill="#FFFFFF" stroke={ink} strokeWidth="1.4" />
        <path d="M12 14L17 18L12 22" stroke={accent} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="21" y1="22" x2="31" y2="22" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
        <rect x="34" y="9" width="6" height="4" rx="1" fill={fill} stroke={accent} strokeWidth="1" />
      </svg>
    );
  }

  if (kind === 'campus') {
    return (
      <svg viewBox="0 0 48 36" fill="none" className="w-12 h-9 shrink-0" aria-hidden="true">
        <rect x="5" y="7" width="38" height="22" rx="3" fill="#FAFAFA" stroke={accent} strokeWidth="1.3" strokeDasharray="3 2" />
        <rect x="13" y="13" width="12" height="10" rx="1.5" fill={fill} stroke={accent} strokeWidth="1.3" />
        <rect x="29" y="13" width="8" height="10" rx="1.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.3" />
        <circle cx="19" cy="18" r="1.5" fill={accent} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 36" fill="none" className="w-12 h-9 shrink-0" aria-hidden="true">
      <line x1="12" y1="22" x2="24" y2="11" stroke={accent} strokeWidth="1.3" />
      <line x1="36" y1="22" x2="24" y2="11" stroke={accent} strokeWidth="1.3" />
      <line x1="12" y1="22" x2="36" y2="22" stroke={accent} strokeWidth="1.3" />
      <circle cx="24" cy="11" r="4" fill={fill} stroke={accent} strokeWidth="1.4" />
      <circle cx="12" cy="24" r="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.4" />
      <circle cx="36" cy="24" r="4" fill="#FFFFFF" stroke={ink} strokeWidth="1.4" />
    </svg>
  );
}
