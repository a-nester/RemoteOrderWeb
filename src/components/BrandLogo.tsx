import React from 'react';
import { clsx } from 'clsx';
import type { EcosystemProduct } from '../theme/brandPalette';

export type BrandBadge = 'CORE' | 'ERP' | 'MOBILE' | 'CLIENT' | false;
export type BrandLogoSize = 'sm' | 'md' | 'lg';
export type BrandLogoMode = 'full' | 'mark' | 'icon';

interface BrandLogoProps {
  /** Ecosystem product variant (preserves identical RO sync-box geometry) */
  variant?: EcosystemProduct;
  /** Display mode: full horizontal logo, standalone mark, or rounded app-icon tile */
  mode?: BrandLogoMode;
  /** Neutral pill-badge displayed next to the wordmark (40-50% of wordmark size) */
  badge?: BrandBadge;
  /** Size preset */
  size?: BrandLogoSize;
  /** Optional wrapper classes */
  className?: string;
}

const SIZE_MAP: Record<
  BrandLogoSize,
  { iconPx: number; textClass: string; badgeClass: string; gapClass: string }
> = {
  sm: {
    iconPx: 26,
    textClass: 'text-[15px] leading-none',
    badgeClass: 'text-[8px] px-1.5 py-0.5',
    gapClass: 'gap-2',
  },
  md: {
    iconPx: 32,
    textClass: 'text-[19px] leading-none',
    badgeClass: 'text-[9.5px] px-1.5 py-0.5',
    gapClass: 'gap-2.5',
  },
  lg: {
    iconPx: 44,
    textClass: 'text-[26px] leading-none',
    badgeClass: 'text-[11px] px-2 py-0.5',
    gapClass: 'gap-3',
  },
};

const DEFAULT_BADGE: Record<EcosystemProduct, BrandBadge> = {
  core: 'CORE',
  mobile: 'MOBILE',
  client: 'CLIENT',
  monochrome: false,
};

/**
 * Immutable RO Sync-Box geometric SVG paths (100x100 viewBox).
 * Proportions, arrow angles, and letterforms are strictly locked across all ecosystem products.
 */
function SyncBoxGlyph({
  leftClass,
  rightClass,
  leftFill,
  rightFill,
}: {
  leftClass?: string;
  rightClass?: string;
  leftFill?: string;
  rightFill?: string;
}) {
  return (
    <g fillRule="evenodd">
      {/* Left / Top Sync Half + Geometric Letter R */}
      <g className={leftClass} fill={leftFill}>
        <path d="M10.5 47.5V23.5C10.5 15.8 16.3 10.5 24 10.5H46.5V5.6C46.5 4.4 47.9 3.7 48.9 4.4L59.8 13C60.6 13.6 60.6 14.8 59.8 15.4L48.9 24C47.9 24.7 46.5 24 46.5 22.8V17.9H24.5C20.6 17.9 17.9 20.4 17.9 24V40.5Z" />
        <path d="M17.9 51V76C17.9 79.6 20.6 82.1 24.5 82.1H36.5V89.5H24C16.3 89.5 10.5 84.2 10.5 76.5V58Z" />
        <path
          fillRule="evenodd"
          d="M25.5 33.5H38.5C44.9 33.5 48.9 37.3 48.9 43.3C48.9 47.9 46.5 51.3 42.2 52.5L49.5 66.5H41.6L35.2 53.6H32.3V66.5H25.5ZM32.3 39.7V47.4H37.9C40.6 47.4 42.1 45.9 42.1 43.5C42.1 41.1 40.6 39.7 37.9 39.7Z"
        />
      </g>

      {/* Right / Bottom Sync Half + Geometric Letter O */}
      <g className={rightClass} fill={rightFill}>
        <path d="M63.5 10.5H76C83.7 10.5 89.5 15.8 89.5 23.5V42L82.1 49V24C82.1 20.4 79.4 17.9 75.5 17.9H63.5Z" />
        <path d="M89.5 52.5V76.5C89.5 84.2 83.7 89.5 76 89.5H53.5V94.4C53.5 95.6 52.1 96.3 51.1 95.6L40.2 87C39.4 86.4 39.4 85.2 40.2 84.6L51.1 76C52.1 75.3 53.5 76 53.5 77.2V82.1H75.5C79.4 82.1 82.1 79.6 82.1 76V59.5Z" />
        <path
          fillRule="evenodd"
          d="M63.3 33C70.5 33 74.5 37.3 74.5 44.5V55.5C74.5 62.7 70.5 67 63.3 67C56.1 67 52.1 62.7 52.1 55.5V44.5C52.1 37.3 56.1 33 63.3 33ZM63.3 39.5C60.1 39.5 58.7 41.4 58.7 44.8V55.2C58.7 58.6 60.1 60.5 63.3 60.5C66.5 60.5 67.9 58.6 67.9 55.2V44.8C67.9 41.4 66.5 39.5 63.3 39.5Z"
        />
      </g>
    </g>
  );
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'core',
  mode = 'full',
  badge,
  size = 'md',
  className,
}) => {
  const { iconPx, textClass, badgeClass, gapClass } = SIZE_MAP[size];
  const resolvedBadge = badge === undefined ? DEFAULT_BADGE[variant] : badge;

  const renderMark = () => {
    if (mode === 'icon') {
      // Rounded-square app tile variant (Core / Mobile / Client / Monochrome)
      if (variant === 'monochrome') {
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="2" width="96" height="96" rx="22" fill="#FFFFFF" stroke="#000000" strokeWidth="4" />
            <g transform="translate(15, 15) scale(0.7)">
              <SyncBoxGlyph leftFill="#000000" rightFill="#000000" />
            </g>
          </svg>
        );
      }

      const tileConfig =
        variant === 'mobile'
          ? { bg: '#0EA5E9', left: '#2E3192', right: '#FFFFFF' }
          : variant === 'client'
          ? { bg: '#0D9488', left: '#2E3192', right: '#FFFFFF' }
          : { bg: '#2E3192', left: '#FFFFFF', right: '#22D3EE' };

      return (
        <svg
          width={iconPx}
          height={iconPx}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect x="0" y="0" width="100" height="100" rx="22" fill={tileConfig.bg} />
          <g transform="translate(14, 14) scale(0.72)">
            <SyncBoxGlyph leftFill={tileConfig.left} rightFill={tileConfig.right} />
          </g>
        </svg>
      );
    }

    // Standard transparent RO sync-box mark
    if (variant === 'monochrome') {
      return (
        <svg
          width={iconPx}
          height={iconPx}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="shrink-0"
        >
          <SyncBoxGlyph leftFill="#000000" rightFill="#000000" />
        </svg>
      );
    }

    if (variant === 'client') {
      return (
        <svg
          width={iconPx}
          height={iconPx}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="shrink-0"
        >
          <SyncBoxGlyph
            leftClass="fill-[#0D9488] dark:fill-[#2DD4BF]"
            rightClass="fill-[#10B981] dark:fill-[#34D399]"
          />
        </svg>
      );
    }

    if (variant === 'mobile') {
      return (
        <svg
          width={iconPx}
          height={iconPx}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="shrink-0"
        >
          <SyncBoxGlyph
            leftClass="fill-[#2E3192] dark:fill-[#818CF8]"
            rightClass="fill-[#0EA5E9] dark:fill-[#38BDF8]"
          />
        </svg>
      );
    }

    // Default: Core (Deep Indigo #2E3192/#3730A3 + Logistics Cyan #06B6D4)
    return (
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="shrink-0"
      >
        <SyncBoxGlyph
          leftClass="fill-[#2E3192] dark:fill-[#818CF8]"
          rightClass="fill-[#06B6D4] dark:fill-[#22D3EE]"
        />
      </svg>
    );
  };

  if (mode === 'mark' || mode === 'icon') {
    return (
      <span className={clsx('inline-flex items-center', className)} aria-label="RemoteOrder">
        {renderMark()}
      </span>
    );
  }

  return (
    <span className={clsx('inline-flex items-center select-none', gapClass, className)}>
      {renderMark()}
      <span className="inline-flex items-center gap-1.5">
        <span
          className={clsx(
            'font-bold tracking-tight',
            textClass,
            variant === 'monochrome'
              ? 'text-black'
              : 'text-[#0F172A] dark:text-[#F8FAFC]'
          )}
        >
          RemoteOrder
        </span>
        {resolvedBadge && (
          <span
            className={clsx(
              'inline-flex items-center font-bold uppercase tracking-wider rounded-full border leading-none',
              badgeClass,
              variant === 'monochrome'
                ? 'border-black text-black bg-white'
                : 'border-slate-300/90 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            )}
          >
            {resolvedBadge}
          </span>
        )}
      </span>
    </span>
  );
};

export default BrandLogo;
