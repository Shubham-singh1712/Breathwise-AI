import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export function BrandLogo({ className = '', size = 'md', showSubtitle = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 22 : size === 'lg' ? 36 : 28;

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Refined Earth Intelligence Globe Glyph */}
      <div className="relative flex items-center justify-center">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-300 hover:scale-105"
          aria-hidden="true"
        >
          {/* Outer Earth Sphere */}
          <circle cx="16" cy="16" r="13" fill="url(#earthSphereGrad)" stroke="rgba(155, 175, 156, 0.35)" strokeWidth="1" />

          {/* Delicate Equatorial Orbit Line */}
          <ellipse cx="16" cy="16" rx="14" ry="5.5" stroke="rgba(120, 168, 206, 0.45)" strokeWidth="0.8" transform="rotate(-20 16 16)" />

          {/* Continent Silhouette Hints in Sage/Emerald */}
          <path
            d="M 12 11 C 14 10 17 12 18 14 C 18.5 16 17 19 15 21 C 14 20 13 18 12.5 16 Z"
            fill="#477B60"
            opacity="0.8"
          />
          <circle cx="21" cy="12" r="1.5" fill="#9BAF9C" opacity="0.9" />

          {/* Warm Ivory Telemetry Star */}
          <circle cx="16" cy="16" r="1.5" fill="#F0EFE6" />

          <defs>
            <linearGradient id="earthSphereGrad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10231D" />
              <stop offset="0.5" stopColor="#0B1420" />
              <stop offset="1" stopColor="#080D12" />
            </linearGradient>
          </defs>
        </svg>

        {/* Ambient Subtle Emerald/Atmospheric Halo */}
        <span className="absolute -inset-1 rounded-full bg-[#477B60]/20 blur-sm pointer-events-none" />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className="font-serif font-bold tracking-tight text-[#F0EFE6] text-lg sm:text-xl">
            Breathe<span className="text-[#9BAF9C] font-normal">Wise</span>
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] font-sans font-medium text-[#9BAF9C]/80 tracking-widest uppercase">
            Earth Intelligence
          </span>
        )}
      </div>
    </div>
  );
}
