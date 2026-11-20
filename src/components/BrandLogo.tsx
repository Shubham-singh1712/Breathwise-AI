import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export function BrandLogo({ className = '', size = 'md', showSubtitle = true }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 44 : 32;

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Earth/Globe Inspired Modern Environmental Symbol */}
      <div className="relative flex items-center justify-center">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-300 hover:scale-105"
          aria-hidden="true"
        >
          {/* Deep Forest Gradient Base Globe */}
          <circle cx="24" cy="24" r="21" fill="url(#globeGrad)" stroke="#15803d" strokeWidth="1.5" />
          
          {/* Atmospheric Airflow Circulation Arcs */}
          <path
            d="M 6 24 C 6 15 15 8 24 8 C 33 8 40 14 42 22"
            stroke="#4ade80"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="1 3"
          />
          <path
            d="M 42 24 C 42 33 33 40 24 40 C 15 40 8 34 6 26"
            stroke="#86efac"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Earth Continents / Biosphere Topography */}
          <path
            d="M 17 14 C 19 12 25 13 28 16 C 30 18 29 22 25 24 C 21 26 19 28 20 32 C 16 32 14 27 15 23 C 16 19 15 16 17 14 Z"
            fill="#15803d"
            opacity="0.9"
          />
          <path
            d="M 33 25 C 36 27 38 31 36 34 C 33 37 30 36 29 34 C 28 32 30 28 33 25 Z"
            fill="#16a34a"
            opacity="0.85"
          />

          {/* Central Protective Shield Node / Purity Core */}
          <circle cx="24" cy="24" r="4.5" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="1.5" fill="#ffffff" />

          {/* Definitions */}
          <defs>
            <linearGradient id="globeGrad" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#052e16" />
              <stop offset="0.6" stopColor="#064e3b" />
              <stop offset="1" stopColor="#0f766e" />
            </linearGradient>
          </defs>
        </svg>

        {/* Ambient Halo */}
        <span className="absolute -inset-1 rounded-full bg-emerald-500/10 blur-sm pointer-events-none" />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-100 text-lg leading-tight">
            Aero<span className="text-emerald-600 dark:text-emerald-400">Shield</span>
          </span>
          <span className="rounded bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
            v1.0
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tracking-normal">
            Urban Air Quality & Smog Assistant
          </span>
        )}
      </div>
    </div>
  );
}

