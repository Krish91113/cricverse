'use client';

import { getFranchiseByKey } from '@cricverse/game-rules';
import { cn } from '@/lib/cn';

interface FranchiseLogoProps {
  franchiseKey?: string | null;
  shortCode?: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<FranchiseLogoProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-14 w-14',
};

/**
 * Custom-drawn inline SVG emblem crests for all 10 IPL Auction Arena franchises.
 * Fan-tribute vector art (zero external image dependencies, instant crisp rendering).
 */
export function FranchiseLogo({
  franchiseKey,
  shortCode,
  primaryColor,
  secondaryColor,
  size = 'md',
  className,
}: FranchiseLogoProps) {
  const meta = getFranchiseByKey(franchiseKey);
  const code = (meta?.shortCode || shortCode || 'CV').toUpperCase();
  const primary = meta?.primaryColor || primaryColor || '#171B16';
  const secondary = meta?.secondaryColor || secondaryColor || '#C8FF45';
  const fontSize = code.length >= 4 ? 11.5 : code.length === 3 ? 14.5 : 18;

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center select-none',
        SIZE_CLASS[size],
        className,
      )}
      title={meta?.name || code}
      aria-label={`${meta?.name || code} emblem`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm" role="img" aria-hidden="true">
        {code === 'MI' && (
          <>
            <circle cx="32" cy="32" r="29" fill={primary} stroke={secondary} strokeWidth="2.8" />
            <g stroke={secondary} strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
              <line x1="32" y1="5" x2="32" y2="11" />
              <line x1="32" y1="53" x2="32" y2="59" />
              <line x1="5" y1="32" x2="11" y2="32" />
              <line x1="53" y1="32" x2="59" y2="32" />
              <line x1="13" y1="13" x2="17" y2="17" />
              <line x1="47" y1="47" x2="51" y2="51" />
              <line x1="51" y1="13" x2="47" y2="17" />
              <line x1="17" y1="47" x2="13" y2="51" />
            </g>
            <circle cx="32" cy="32" r="20" fill="#003370" stroke={secondary} strokeWidth="1.2" />
            <path d="M16 42 Q32 49 48 42" fill="none" stroke={secondary} strokeWidth="2" />
            <text x="32" y="38" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.5">
              MI
            </text>
          </>
        )}

        {code === 'CSK' && (
          <>
            <path d="M8 15 L32 6 L56 15 L52 44 L32 59 L12 44 Z" fill={primary} stroke={secondary} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M21 18 L26 11 L32 17 L38 11 L43 18 Z" fill="#1E293B" />
            <path d="M15 24 L49 24" stroke="#1E293B" strokeWidth="1.8" opacity="0.35" />
            <path d="M19 42 L32 51 L45 42" fill="none" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <text x="32" y="38" textAnchor="middle" fill="#0F172A" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.3">
              CSK
            </text>
          </>
        )}

        {code === 'RCB' && (
          <>
            <path d="M10 10 H54 V39 L32 58 L10 39 Z" fill={secondary} stroke="#D4AF37" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M13 13 H51 V37 L32 53 L13 37 Z" fill={primary} />
            <path d="M13 13 H32 V53 L13 37 Z" fill="#0F0F10" opacity="0.48" />
            <path d="M23 19 L27 14 L32 18 L37 14 L41 19 Z" fill="#D4AF37" />
            <text x="32" y="38" textAnchor="middle" fill="#FDE68A" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.4">
              RCB
            </text>
          </>
        )}

        {code === 'KKR' && (
          <>
            <path d="M32 5 L56 17 L50 47 L32 59 L14 47 L8 17 Z" fill={primary} stroke={secondary} strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M18 20 L32 11 L46 20 L42 25 L32 19 L22 25 Z" fill={secondary} />
            <path d="M20 45 L32 51 L44 45" fill="none" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
            <text x="32" y="39" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.3">
              KKR
            </text>
          </>
        )}

        {code === 'SRH' && (
          <>
            <circle cx="32" cy="32" r="29" fill={secondary} stroke={primary} strokeWidth="2.8" />
            <path d="M12 31 A20 20 0 0 1 52 31 Z" fill={primary} />
            <g stroke="#FFB547" strokeWidth="2.2" strokeLinecap="round">
              <line x1="32" y1="8" x2="32" y2="14" />
              <line x1="17" y1="14" x2="21" y2="19" />
              <line x1="47" y1="14" x2="43" y2="19" />
              <line x1="10" y1="25" x2="15" y2="27" />
              <line x1="54" y1="25" x2="49" y2="27" />
            </g>
            <line x1="10" y1="31" x2="54" y2="31" stroke="#FFB547" strokeWidth="1.6" />
            <text x="32" y="46" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.4">
              SRH
            </text>
          </>
        )}

        {code === 'RR' && (
          <>
            <path d="M32 6 L56 18 L51 46 L32 58 L13 46 L8 18 Z" fill={primary} stroke="#F8FAFC" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M14 28 H50 L47 45 L32 54 L17 45 Z" fill={secondary} />
            <path d="M20 22 L25 14 L32 20 L39 14 L44 22 Z" fill="#FDE047" />
            <circle cx="32" cy="11" r="2.1" fill="#FFFFFF" />
            <text x="32" y="43" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize + 1} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.6">
              RR
            </text>
          </>
        )}

        {code === 'DC' && (
          <>
            <path d="M8 14 L32 6 L56 14 L52 44 L32 59 L12 44 Z" fill={primary} stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="32,6 56,14 52,44 32,59" fill={secondary} opacity="0.92" />
            <path d="M18 22 L32 14 L46 22" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16 42 L48 21" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.35" />
            <text x="32" y="40" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.6">
              DC
            </text>
          </>
        )}

        {code === 'PBKS' && (
          <>
            <path d="M10 11 H54 V37 L32 58 L10 37 Z" fill={primary} stroke={secondary} strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M16 17 H48" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M21 22 L32 15 L43 22" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18 41 L32 50 L46 41" fill="none" stroke={secondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <text x="32" y="38" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.2">
              PBKS
            </text>
          </>
        )}

        {code === 'GT' && (
          <>
            <polygon points="32,4 58,28 32,60 6,28" fill={primary} stroke={secondary} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="32,10 50,28 32,52 14,28" fill="none" stroke={secondary} strokeWidth="1.2" opacity="0.7" />
            <path d="M35 12 L27 25 H33 L29 33" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
            <text x="32" y="37" textAnchor="middle" fill={secondary} fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.6">
              GT
            </text>
          </>
        )}

        {code === 'LSG' && (
          <>
            <rect x="6" y="10" width="52" height="44" rx="10" fill={primary} stroke="#38BDF8" strokeWidth="2.4" />
            <path d="M10 18 H54" stroke="#F26522" strokeWidth="3.2" />
            <path d="M10 22 H54" stroke="#FFFFFF" strokeWidth="1.8" />
            <path d="M10 25.5 H54" stroke="#16A34A" strokeWidth="2.8" />
            <path d="M21 48 L32 52 L43 48" fill="none" stroke="#F26522" strokeWidth="2.2" strokeLinecap="round" />
            <text x="32" y="42" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif" letterSpacing="0.3">
              LSG
            </text>
          </>
        )}

        {!['MI', 'CSK', 'RCB', 'KKR', 'SRH', 'RR', 'DC', 'PBKS', 'GT', 'LSG'].includes(code) && (
          <>
            <rect x="6" y="6" width="52" height="52" rx="8" fill={primary} stroke={secondary} strokeWidth="2.8" />
            <text x="32" y="38" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize={fontSize} fontFamily="'Archivo Black', 'Space Grotesk', system-ui, sans-serif">
              {code}
            </text>
          </>
        )}
      </svg>
    </span>
  );
}
