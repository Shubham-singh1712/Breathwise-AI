'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

export interface CityCardItem {
  city: string;
  state: string;
  stationName: string | null;
  aqiValue: number | null;
  aqiCategory: string | null;
  dominantPollutant: string | null;
  observationTimestamp: string | null;
  freshnessStatus: string;
  stationCount: number;
}

interface IndiaCityCardsStripProps {
  cities: CityCardItem[];
  selectedCityName: string;
  onSelectCity: (cityName: string) => void;
}

export function getCpcbCategoryColors(category: string | null | undefined, aqi: number | null): {
  badge: string;
  accent: string;
  bar: string;
} {
  const cat = (category || '').toLowerCase();
  if (aqi === null) {
    return {
      badge: 'border-[#F0EFE6]/15 bg-[#080D12] text-[#9BAF9C]',
      accent: 'text-[#9BAF9C]',
      bar: '#64748b',
    };
  }
  if (cat.includes('good') || aqi <= 50) {
    return {
      badge: 'border-[#477B60]/50 bg-[#477B60]/15 text-[#8FD4AD]',
      accent: 'text-[#8FD4AD]',
      bar: '#477B60',
    };
  }
  if (cat.includes('satisfactory') || aqi <= 100) {
    return {
      badge: 'border-[#76A347]/50 bg-[#76A347]/15 text-[#B4DF7E]',
      accent: 'text-[#B4DF7E]',
      bar: '#76A347',
    };
  }
  if (cat.includes('moderate') || aqi <= 200) {
    return {
      badge: 'border-[#D9B675]/50 bg-[#D9B675]/15 text-[#D9B675]',
      accent: 'text-[#D9B675]',
      bar: '#D9B675',
    };
  }
  if (cat === 'poor' || (aqi > 200 && aqi <= 300)) {
    return {
      badge: 'border-[#D97A3E]/50 bg-[#D97A3E]/15 text-[#F29C63]',
      accent: 'text-[#F29C63]',
      bar: '#D97A3E',
    };
  }
  if (cat.includes('very poor') || aqi <= 400) {
    return {
      badge: 'border-[#C84B4B]/50 bg-[#C84B4B]/15 text-[#F28484]',
      accent: 'text-[#F28484]',
      bar: '#C84B4B',
    };
  }
  return {
    badge: 'border-[#A8385D]/60 bg-[#A8385D]/20 text-[#F48FB1]',
    accent: 'text-[#F48FB1]',
    bar: '#A8385D',
  };
}

export function IndiaCityCardsStrip({
  cities,
  selectedCityName,
  onSelectCity,
}: IndiaCityCardsStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);

  const scrollStrip = (direction: 'prev' | 'next') => {
    if (!stripRef.current) return;
    const offset = direction === 'prev' ? -320 : 320;
    stripRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#9BAF9C]">
            India City Intelligence Cards ({cities.length})
          </span>
          <p className="text-xs text-[#9BAF9C]">
            Select any city card to synchronize the main AQI panel, pollutant matrix, weather context, and Solutions Centre.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollStrip('prev')}
            aria-label="Scroll city cards left"
            className="rounded-xl border border-[#F0EFE6]/15 bg-[#0B1420] p-2 text-[#F0EFE6] hover:border-[#477B60] transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollStrip('next')}
            aria-label="Scroll city cards right"
            className="rounded-xl border border-[#F0EFE6]/15 bg-[#0B1420] p-2 text-[#F0EFE6] hover:border-[#477B60] transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={stripRef}
        className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-thin"
      >
        {cities.map((city) => {
          const isActive = city.city === selectedCityName;
          const colors = getCpcbCategoryColors(city.aqiCategory, city.aqiValue);

          return (
            <button
              key={city.city}
              type="button"
              onClick={() => onSelectCity(city.city)}
              aria-pressed={isActive}
              className={`snap-start shrink-0 w-60 rounded-2xl border p-4 text-left transition ${
                isActive
                  ? 'border-[#477B60] bg-[#10231D]/85 ring-2 ring-[#477B60]/35'
                  : 'border-[#F0EFE6]/10 bg-[#0B1420]/85 hover:border-[#477B60]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-serif text-base font-bold text-[#F0EFE6] truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#78A8CE] shrink-0" />
                    <span className="truncate">{city.city}</span>
                  </div>
                  <div className="text-[11px] text-[#9BAF9C] truncate">{city.state}</div>
                </div>
                <span
                  className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-mono uppercase ${colors.badge}`}
                >
                  {city.aqiCategory || 'Unavailable'}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-3xl font-bold font-mono ${colors.accent}`}>
                    {city.aqiValue !== null ? city.aqiValue : '—'}
                  </span>
                  <span className="text-[10px] font-mono text-[#9BAF9C]">NAQI</span>
                </div>
                <span className="text-[11px] font-mono text-[#78A8CE]">
                  {city.dominantPollutant || 'N/A'}
                </span>
              </div>

              <div className="mt-2 pt-2 border-t border-[#F0EFE6]/10 flex items-center justify-between text-[10px] text-[#9BAF9C]">
                <span className="truncate max-w-[140px]">
                  {city.stationName || 'No active station'}
                </span>
                <span className="font-mono uppercase">{city.freshnessStatus}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
