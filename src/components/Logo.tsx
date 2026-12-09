/**
 * Logo vectoriel personnalisé de L'UNIVERS DE LE_RICHE.
 * Représente un prisme architectural et une orbite violette sur fond bleu nuit.
 */

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  darkBackground?: boolean;
}

export function Logo({ size = 38, showWordmark = true, darkBackground = false }: LogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Logo L'UNIVERS DE LE_RICHE"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="universBg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="universViolet" x1="10" y1="12" x2="38" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>

        {/* Socle carré arrondi Bleu Nuit */}
        <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#universBg)" />
        <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="#6D28D9" strokeOpacity="0.45" strokeWidth="1.5" />

        {/* Orbite inclinée */}
        <ellipse
          cx="24"
          cy="24"
          rx="16"
          ry="7.5"
          transform="rotate(-28 24 24)"
          stroke="url(#universViolet)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Monogramme central géométrique (L & U stylisés) */}
        <path
          d="M19 14.5V29.5H29.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33.5" cy="15.5" r="2.5" fill="#A78BFA" />
      </svg>

      {showWordmark && (
        <div className="min-w-0">
          <p
            className={`font-display text-sm font-bold tracking-tight leading-tight whitespace-nowrap truncate ${
              darkBackground ? 'text-white' : 'text-slate-900'
            }`}
          >
            L'UNIVERS DE LE_RICHE
          </p>
          <p
            className={`text-[11px] leading-tight truncate ${
              darkBackground ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Ma vie, mes études, mon organisation.
          </p>
        </div>
      )}
    </div>
  );
}
