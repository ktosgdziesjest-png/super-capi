import { CitrusType, SkinId } from '../game/types';

export function TitleEmblem() {
  return (
    <svg
      viewBox="0 0 560 120"
      className="w-full max-w-[490px] h-auto select-none drop-shadow-[0_5px_0_rgba(44,26,18,1)]"
      role="img"
      aria-label="Super Capibara Mario"
    >
      {/* Cute capybara ear peeking behind the S */}
      <ellipse cx="78" cy="30" rx="14" ry="15" fill="#7D543A" stroke="#2C1A12" strokeWidth="5" />
      <ellipse cx="102" cy="26" rx="12" ry="12" fill="#F48C25" stroke="#2C1A12" strokeWidth="4.5" />
      <ellipse cx="108" cy="14" rx="8" ry="4" transform="rotate(-25 108 14)" fill="#58A84D" stroke="#2C1A12" strokeWidth="3.5" />

      {/* Pineapple crown peeking behind right */}
      <path
        d="M462 34 L452 14 L468 24 L478 8 L484 26 L500 16 L490 36 Z"
        fill="#4E9C45"
        stroke="#2C1A12"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <circle cx="477" cy="42" r="14" fill="#F8D947" stroke="#2C1A12" strokeWidth="4.5" />

      {/* Main chunky playful typography */}
      <text
        x="280"
        y="50"
        textAnchor="middle"
        fontFamily="Fredoka, system-ui, sans-serif"
        fontSize="36"
        fontWeight="700"
        fill="#F8D947"
        stroke="#2C1A12"
        strokeWidth="8"
        paintOrder="stroke fill"
        letterSpacing="2"
      >
        SUPER
      </text>
      <text
        x="280"
        y="99"
        textAnchor="middle"
        fontFamily="Fredoka, system-ui, sans-serif"
        fontSize="50"
        fontWeight="700"
        fill="#FBF3D5"
        stroke="#2C1A12"
        strokeWidth="10"
        paintOrder="stroke fill"
        letterSpacing="1"
      >
        CAPIBARA MARIO
      </text>
    </svg>
  );
}

export function CapybaraAvatar({ skin, size = 44 }: { skin: SkinId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {/* Ears */}
      <ellipse cx="20" cy="20" rx="6" ry="7" fill="#7D543A" stroke="#2C1A12" strokeWidth="3.2" />
      <ellipse cx="44" cy="20" rx="6" ry="7" fill="#7D543A" stroke="#2C1A12" strokeWidth="3.2" />

      {/* Head */}
      <ellipse cx="32" cy="36" rx="20" ry="17" fill="#C69567" stroke="#2C1A12" strokeWidth="3.5" />

      {/* Darker rounded snout */}
      <rect x="23" y="33" width="18" height="14" rx="7" fill="#7D543A" stroke="#2C1A12" strokeWidth="2.8" />
      {/* Y nose */}
      <path d="M29 37 L32 40 L35 37 M32 40 L32 44" stroke="#2C1A12" strokeWidth="2.4" fill="none" strokeLinecap="round" />

      {/* Blush cheeks */}
      <ellipse cx="18" cy="39" rx="4.5" ry="2.8" fill="#E57E77" />
      <ellipse cx="46" cy="39" rx="4.5" ry="2.8" fill="#E57E77" />

      {/* Eyes */}
      {skin === 'dj' || skin === 'sleepy' ? (
        <>
          <path d="M20 31 L26 32" stroke="#2C1A12" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M38 32 L44 31" stroke="#2C1A12" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="22.5" cy="31" r="2.6" fill="#2C1A12" />
          <circle cx="41.5" cy="31" r="2.6" fill="#2C1A12" />
        </>
      )}

      {/* Skin accessories matching drawing */}
      {skin === 'scarf' && (
        <path
          d="M15 48 Q32 56 49 48 L49 55 Q32 62 15 55 Z"
          fill="#82BFA8"
          stroke="#2C1A12"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}

      {skin === 'dj' && (
        <>
          <path d="M12 33 Q12 12 32 12 Q52 12 52 33" fill="none" stroke="#2C1A12" strokeWidth="5.5" />
          <path d="M12 33 Q12 12 32 12 Q52 12 52 33" fill="none" stroke="#8AC7E5" strokeWidth="2.6" />
          <rect x="7" y="28" width="9" height="16" rx="4.5" fill="#8AC7E5" stroke="#2C1A12" strokeWidth="3" />
          <rect x="48" y="28" width="9" height="16" rx="4.5" fill="#8AC7E5" stroke="#2C1A12" strokeWidth="3" />
          <circle cx="32" cy="11" r="5.5" fill="#F07D6C" stroke="#2C1A12" strokeWidth="3" />
        </>
      )}

      {skin === 'bell' && (
        <>
          <path
            d="M16 48 Q32 55 48 48 L47 54 Q32 60 17 54 Z"
            fill="#D44E49"
            stroke="#2C1A12"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="55" r="6" fill="#F7D560" stroke="#2C1A12" strokeWidth="2.8" />
          <circle cx="32" cy="56" r="1.5" fill="#2C1A12" />
        </>
      )}

      {skin === 'yuzu' && (
        <>
          <rect x="21" y="16" width="22" height="7" rx="3.5" fill="#FFFFFF" stroke="#2C1A12" strokeWidth="2.8" />
          <circle cx="32" cy="11" r="7" fill="#F48C25" stroke="#2C1A12" strokeWidth="2.8" />
          <ellipse cx="38" cy="5" rx="5" ry="2.5" transform="rotate(-25 38 5)" fill="#58A84D" stroke="#2C1A12" strokeWidth="2.2" />
        </>
      )}

      {skin === 'sky' && (
        <>
          <path d="M13 28 Q13 13 32 13 Q51 13 51 28 Z" fill="#5C94FC" stroke="#2C1A12" strokeWidth="3" strokeLinejoin="round" />
          <rect x="10" y="25" width="7" height="12" rx="3" fill="#3B6FD4" stroke="#2C1A12" strokeWidth="2.5" />
          <rect x="47" y="25" width="7" height="12" rx="3" fill="#3B6FD4" stroke="#2C1A12" strokeWidth="2.5" />
          <circle cx="24" cy="21" r="6" fill="#FFE76B" stroke="#2C1A12" strokeWidth="2.6" />
          <circle cx="40" cy="21" r="6" fill="#FFE76B" stroke="#2C1A12" strokeWidth="2.6" />
          <circle cx="24" cy="21" r="3.4" fill="#C9F0FF" />
          <circle cx="40" cy="21" r="3.4" fill="#C9F0FF" />
        </>
      )}

      {skin === 'bamboo' && (
        <>
          <path d="M12 24 L4 18 L6 28 L13 28 Z" fill="#4F9E54" stroke="#2C1A12" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="13" y="20" width="38" height="7" rx="3.5" fill="#4F9E54" stroke="#2C1A12" strokeWidth="2.8" />
          <ellipse cx="32" cy="17" rx="6" ry="3" transform="rotate(-20 32 17)" fill="#9CE077" stroke="#2C1A12" strokeWidth="2.4" />
        </>
      )}

      {skin === 'cactus' && (
        <>
          <path d="M22 49 L42 49 L32 60 Z" fill="#E55A4E" stroke="#2C1A12" strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="9" y="18" width="46" height="6.5" rx="3.2" fill="#D98C45" stroke="#2C1A12" strokeWidth="2.8" />
          <rect x="19" y="6" width="26" height="14" rx="5" fill="#D98C45" stroke="#2C1A12" strokeWidth="2.8" />
          <rect x="20" y="14" width="24" height="4" fill="#5C3C2D" />
        </>
      )}

      {skin === 'lava' && (
        <>
          <rect x="15" y="17" width="34" height="7" rx="3.5" fill="#FF622E" stroke="#2C1A12" strokeWidth="2.8" />
          <path
            d="M19 18 L22 7 L28 14 L32 4 L36 14 L42 7 L45 18 Z"
            fill="#FFD15C"
            stroke="#2C1A12"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </>
      )}

      {skin === 'knight' && (
        <>
          <path d="M28 16 Q16 3 34 5 Q40 9 36 17 Z" fill="#5C94FC" stroke="#2C1A12" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M13 28 Q13 13 32 13 Q51 13 51 28 Z" fill="#A9C2D9" stroke="#2C1A12" strokeWidth="3" strokeLinejoin="round" />
          <rect x="18" y="21" width="28" height="5.5" rx="2.5" fill="#6B88A3" stroke="#2C1A12" strokeWidth="2.4" />
        </>
      )}

      {skin === 'king' && (
        <>
          <path
            d="M15 48 Q32 55 49 48 L48 55 Q32 61 16 55 Z"
            fill="#D44E49"
            stroke="#2C1A12"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="54" r="4" fill="#F8D947" stroke="#2C1A12" strokeWidth="2.4" />
          <path
            d="M18 20 L19 7 L26 14 L32 4 L38 14 L45 7 L46 20 Z"
            fill="#F8D947"
            stroke="#2C1A12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="15" r="3" fill="#D44E49" stroke="#2C1A12" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

export function CitrusSvg({ kind, size = 26 }: { kind: CitrusType; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {kind === 'lava' && (
        <>
          <circle cx="16" cy="18" r="10.5" fill="#FF622E" stroke="#2C1A12" strokeWidth="2.5" />
          <path d="M12 9 Q16 1 20 9 Z" fill="#FFD15C" stroke="#2C1A12" strokeWidth="2.2" />
          <ellipse cx="22" cy="9" rx="4.5" ry="2.4" transform="rotate(-25 22 9)" fill="#58A84D" stroke="#2C1A12" strokeWidth="2" />
        </>
      )}
      {kind === 'pineapple' && (
        <>
          <path d="M10 12 L7 5 L13 9 L16 3 L19 9 L25 5 L22 12 Z" fill="#4E9C45" stroke="#2C1A12" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="16" cy="20" rx="10" ry="9" fill="#F8D947" stroke="#2C1A12" strokeWidth="2.5" />
          <path d="M11 16 L21 24 M21 16 L11 24" stroke="#C4800C" strokeWidth="1.6" />
        </>
      )}
      {kind === 'jump' && (
        <>
          <ellipse cx="5" cy="17" rx="4.5" ry="2.6" transform="rotate(-20 5 17)" fill="#FFF9E5" stroke="#2C1A12" strokeWidth="2" />
          <ellipse cx="27" cy="17" rx="4.5" ry="2.6" transform="rotate(20 27 17)" fill="#FFF9E5" stroke="#2C1A12" strokeWidth="2" />
          <circle cx="16" cy="17" r="9.5" fill="#F48C25" stroke="#2C1A12" strokeWidth="2.5" />
        </>
      )}
      {kind === 'shield' && (
        <>
          <circle cx="16" cy="16" r="11" fill="#FFF4DA" stroke="#2C1A12" strokeWidth="2.5" />
          <circle cx="16" cy="16" r="8.2" fill="#F4728C" />
          <path d="M16 8 L16 24 M8 16 L24 16 M10.5 10.5 L21.5 21.5 M21.5 10.5 L10.5 21.5" stroke="#FFF4DA" strokeWidth="1.6" />
        </>
      )}
    </svg>
  );
}

export function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5 C4.5 15 3 9 7.2 6.2 C9.6 4.6 11.4 6 12 7.5 C12.6 6 14.4 4.6 16.8 6.2 C21 9 19.5 15 12 20.5 Z"
        fill={filled ? '#F06A78' : '#E7D8B4'}
        stroke="#2C1A12"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {filled && <circle cx="8.6" cy="9.2" r="1.5" fill="#FFD6DC" />}
    </svg>
  );
}

export function CoinIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#F7D560" stroke="#2C1A12" strokeWidth="2.5" />
      <circle cx="9.5" cy="9.5" r="2.2" fill="#FFF6C4" />
    </svg>
  );
}
