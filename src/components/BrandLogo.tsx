interface BrandLogoProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
}

export function BrandLogo({ variant = 'dark', compact = false }: BrandLogoProps) {
  const isDarkSurface = variant === 'dark';

  return (
    <div className="flex items-center gap-3 shrink-0 select-none">
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={isDarkSurface ? '#12284B' : '#0B1B34'}
        />
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="7.25"
          stroke={isDarkSurface ? '#1E3E6E' : '#1B3A6B'}
          strokeWidth="1.5"
        />
        {/* Rising analytics bars + retention vector */}
        <rect x="8" y="20" width="4.5" height="8" rx="1.2" fill="#38BDF8" />
        <rect x="15.75" y="15" width="4.5" height="13" rx="1.2" fill="#14B8A6" />
        <rect x="23.5" y="10" width="4.5" height="18" rx="1.2" fill="#FFFFFF" />
        <path
          d="M8.5 16.5L17.8 11.2L26.5 7.5"
          stroke="#2DD4BF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap ${
          compact ? 'text-base' : 'text-lg'
        } ${isDarkSurface ? 'text-white' : 'text-[#0B1B34]'}`}
      >
        Talent<span className={isDarkSurface ? 'text-teal-400' : 'text-teal-600'}>Track</span>
      </span>
    </div>
  );
}
