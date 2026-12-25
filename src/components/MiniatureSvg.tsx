import type { Team, UnitRole } from '../game/types';

interface MiniatureSvgProps {
  role: UnitRole;
  team: Team;
  className?: string;
  guarding?: boolean;
}

export function MiniatureSvg({ role, team, className = 'w-12 h-12', guarding = false }: MiniatureSvgProps) {
  const isPlayer = team === 'player';
  const body = isPlayer ? '#2563EB' : '#D24230';
  const bodyDark = isPlayer ? '#1E3A8A' : '#8E2317';
  const bodyLight = isPlayer ? '#60A5FA' : '#F38B7D';
  const trim = isPlayer ? '#E0EBFF' : '#FDE8E4';
  const baseTop = isPlayer ? '#1D4ED8' : '#C23B2B';

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Grounded contact shadow */}
      <ellipse cx="32" cy="54" rx="19" ry="6.5" fill="rgba(35, 31, 27, 0.24)" />

      {/* Guard aura ring */}
      {guarding && (
        <ellipse
          cx="32"
          cy="50"
          rx="22"
          ry="8.5"
          fill="none"
          stroke="#C78A1C"
          strokeWidth="3.2"
          strokeDasharray="6 3"
        />
      )}

      {/* Ceramic/wood miniature pedestal base */}
      <path
        d="M14 48 L14 52 C14 55.8 22.1 58.5 32 58.5 C41.9 58.5 50 55.8 50 52 L50 48 Z"
        fill={bodyDark}
        stroke="#231F1B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse
        cx="32"
        cy="48"
        rx="18"
        ry="6"
        fill={baseTop}
        stroke="#231F1B"
        strokeWidth="2"
      />
      <ellipse cx="32" cy="47.2" rx="13" ry="3.8" fill={bodyLight} fillOpacity="0.38" />

      {role === 'knight' && (
        <g stroke="#231F1B" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Broad armored torso */}
          <path d="M21 47 L23 30 L41 30 L43 47 Z" fill={body} />
          <path d="M23 30 L32 34 L32 47 L21 47 Z" fill={bodyDark} fillOpacity="0.35" stroke="none" />
          {/* Greatshield */}
          <path
            d="M13 27 L27 27 L27 38 C27 43 20 46 20 46 C20 46 13 43 13 38 Z"
            fill={trim}
          />
          <path d="M20 30 V42 M16 35 H24" stroke={bodyDark} strokeWidth="2.4" />
          {/* Sword upright */}
          <path d="M46 14 L49 34 L43 34 Z" fill="#EFEAE0" />
          <path d="M41 34 H51" stroke="#C78A1C" strokeWidth="3.2" />
          <path d="M46 34 V40" stroke="#5C4330" strokeWidth="3.2" />
          {/* Helmeted head with visor */}
          <path d="M24 27 C24 17 27.5 13 32 13 C36.5 13 40 17 40 27 Z" fill={body} />
          <path d="M27 22 H37" stroke="#231F1B" strokeWidth="2.8" />
          <path d="M29 13 C31 8 36 8 38 12" fill="none" stroke={bodyLight} strokeWidth="3" />
          {/* Specular highlight */}
          <path d="M28 16 C29 15 31 14.5 32 14.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2" />
        </g>
      )}

      {role === 'archer' && (
        <g stroke="#231F1B" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Agile cloak body */}
          <path d="M22 47 L26 28 L38 28 L42 47 Z" fill={body} />
          <path d="M27 32 L37 44" stroke={trim} strokeWidth="2.5" />
          {/* Hooded head */}
          <circle cx="32" cy="21" r="8.2" fill={body} />
          <path d="M24 20 C24 12 31 9 35 12 C39 14 40 18 40 20 Z" fill={bodyDark} />
          <path d="M28 21.5 C30 20 34 20 36 21.5" fill="none" stroke="#F8E7D2" strokeWidth="2.6" />
          {/* Feather */}
          <path d="M36 13 C41 8 44 10 42 15" fill="#F2C14E" stroke="#231F1B" strokeWidth="1.6" />
          {/* Wooden recurve bow */}
          <path d="M44 15 C51 22 51 35 44 42" fill="none" stroke="#6E472B" strokeWidth="3.4" />
          <path d="M44 16 L44 41" stroke="#F8F5EE" strokeWidth="1.4" />
          {/* Ready arrow */}
          <path d="M34 28 H51" stroke="#E5C07B" strokeWidth="2.2" />
          <path d="M49 25 L54 28 L49 31 Z" fill="#EFEAE0" stroke="#231F1B" strokeWidth="1.4" />
          {/* Specular */}
          <path d="M27 14 C29 13 31 12.5 32.5 13" fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.8" />
        </g>
      )}

      {role === 'mage' && (
        <g stroke="#231F1B" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Layered robe */}
          <path d="M19 47 L25 27 L39 27 L45 47 Z" fill={body} />
          <path d="M29 28 L35 28 L38 47 L26 47 Z" fill={trim} />
          {/* Collar mantle */}
          <path d="M22 29 Q32 34 42 29 L39 25 H25 Z" fill={bodyDark} />
          {/* Head & pointed scholar hat */}
          <circle cx="32" cy="22" r="6.5" fill="#F5E6D3" />
          <path d="M19 20 Q32 16 45 20 L32 6 Z" fill={bodyDark} />
          <path d="M25 18 Q32 15 39 18" fill="none" stroke="#EAB308" strokeWidth="2" />
          {/* Staff & wave orb */}
          <path d="M47 19 L45 47" stroke="#6E472B" strokeWidth="3" />
          <circle cx="47.5" cy="15.5" r="5.2" fill="#F2C14E" />
          <circle cx="46" cy="14" r="1.6" fill="#FFFFFF" stroke="none" />
          {/* Push ring hint */}
          <path d="M54 11 C56 14 56 17 54 20" fill="none" stroke={bodyLight} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

export function FlagPropSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <ellipse cx="22" cy="40" rx="11" ry="4" fill="rgba(184, 126, 20, 0.25)" />
      <rect x="19" y="36" width="6" height="5" rx="1.5" fill="#B87E14" stroke="#231F1B" strokeWidth="1.6" />
      <line x1="22" y1="36" x2="22" y2="9" stroke="#5C4330" strokeWidth="3" strokeLinecap="round" />
      <g className="animate-flag-sway">
        <path
          d="M23 11 L40 16.5 L23 23 Z"
          fill="#E5A21C"
          stroke="#231F1B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M26 14.5 L33 16.8" stroke="#FFF8DC" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <circle cx="22" cy="8.5" r="2.6" fill="#F2C14E" stroke="#231F1B" strokeWidth="1.4" />
    </svg>
  );
}

export function RockPropSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <ellipse cx="24" cy="39" rx="16" ry="5" fill="rgba(35, 31, 27, 0.2)" />
      <path
        d="M9 36 L11 22 L20 13 L33 15 L40 26 L38 36 Q24 41 9 36 Z"
        fill="#7E827F"
        stroke="#231F1B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11 22 L20 13 L25 22 L19 35 L9 36 Z" fill="#9AA09B" stroke="none" />
      <path d="M25 22 L33 15 L40 26 L31 31 Z" fill="#636764" stroke="none" />
      <path d="M14 21 L20 15.5 L27 16.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function TitleEmblemSvg({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="48"
        height="48"
        rx="12"
        fill="#5C4330"
        stroke="#231F1B"
        strokeWidth="2.5"
      />
      <rect x="9" y="9" width="38" height="38" rx="8" fill="#F3EFE6" />
      {/* Mini 2x2 board motif */}
      <rect x="11" y="11" width="17" height="17" rx="3" fill="#D7E1CC" />
      <rect x="28" y="28" width="17" height="17" rx="3" fill="#D7E1CC" />
      <rect x="28" y="11" width="17" height="17" rx="3" fill="#EDE5D4" />
      <rect x="11" y="28" width="17" height="17" rx="3" fill="#EDE5D4" />
      {/* Brass flag center */}
      <line x1="28" y1="36" x2="28" y2="14" stroke="#5C4330" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M29 14.5 L40 18.5 L29 23 Z" fill="#E5A21C" stroke="#231F1B" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Player & AI pawns */}
      <circle cx="19" cy="36" r="5.5" fill="#2563EB" stroke="#231F1B" strokeWidth="1.8" />
      <circle cx="37" cy="20" r="0" fill="none" />
      <circle cx="19" cy="19" r="5.5" fill="#C23B2B" stroke="#231F1B" strokeWidth="1.8" />
    </svg>
  );
}
