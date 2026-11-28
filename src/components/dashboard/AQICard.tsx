'use client';

import React from 'react';
import { AirQualityData } from '@/lib/types';
import { AQIScaleId, AQI_SCALES } from '@/lib/aqi-classification';
import { ShieldAlert, Clock, AlertTriangle, Layers, Info } from 'lucide-react';

interface AQICardProps {
  data: AirQualityData;
  activeScale: AQIScaleId;
  onScaleChange: (scale: AQIScaleId) => void;
  onOpenAssistantWithPrompt?: (prompt: string) => void;
}

export function AQICard({ data, activeScale, onScaleChange }: AQICardProps) {
  const currentClassification = data.scales[activeScale] || data.scales.us_epa;
  const colors = currentClassification.colors;
  const scaleInfo = AQI_SCALES[activeScale] || AQI_SCALES.us_epa;

  // Max gauge scale based on scale ID
  const maxScaleVal = scaleInfo.maxScaleValue;
  const progressPercent = Math.min(Math.round((currentClassification.value / maxScaleVal) * 100), 100);

  const isStale = data.freshness?.isStale;
  const isCpcb = activeScale === 'in_cpcb';

  return (
    <div className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-premium transition-all p-6 sm:p-8 space-y-5">
      {/* Subtle ambient tint */}
      <div className={`absolute top-0 right-0 w-96 h-96 bg-gradient-to-br ${colors.gradient} rounded-full blur-3xl pointer-events-none opacity-40`} />

      {/* Top Bar: Scale Selector Tabs & Freshness Tag */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
        {/* AQI Scale Selector */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-xs font-semibold">
          <span className="text-[11px] uppercase tracking-wider text-zinc-400 px-2 hidden sm:inline">
            AQI Scale:
          </span>
          <button
            type="button"
            onClick={() => onScaleChange('in_cpcb')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeScale === 'in_cpcb'
                ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 font-bold shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            🇮🇳 Indian CPCB
          </button>
          <button
            type="button"
            onClick={() => onScaleChange('us_epa')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeScale === 'us_epa'
                ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 font-bold shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            US EPA AQI
          </button>
          <button
            type="button"
            onClick={() => onScaleChange('eu_eaqi')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeScale === 'eu_eaqi'
                ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 font-bold shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            European AQI
          </button>
        </div>

        {/* Observation Timestamp & Freshness */}
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Clock className="w-3.5 h-3.5" />
          <span>{data.freshness?.label || 'Observed recently'}</span>
          {isStale && (
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold text-[10px] flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Stale Warning
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Metric & Severity Label */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.badgeBg} border ${colors.border}`}>
              <ShieldAlert className="w-3.5 h-3.5" />
              {currentClassification.category}
            </span>
            <span className="text-xs text-zinc-500 font-medium">
              Standard: <strong>{scaleInfo.name}</strong>
            </span>
          </div>

          <div className="flex items-baseline gap-4">
            <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              {currentClassification.value}
            </span>
            <div className="flex flex-col">
              <span className="text-xs uppercase font-bold tracking-wider text-zinc-400 dark:text-zinc-500">
                {scaleInfo.fullName}
              </span>
              <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                Dominant: <strong className="text-zinc-900 dark:text-zinc-100">{currentClassification.dominantPollutant || data.dominantPollutant}</strong>
              </span>
            </div>
          </div>

          {/* Visual Scale Meter */}
          <div className="w-full max-w-md pt-1">
            <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
              <div
                className={`h-full ${colors.bg} transition-all duration-700 ease-out`}
                style={{ width: `${Math.max(progressPercent, 4)}%` }}
              />
            </div>
            {isCpcb ? (
              <div className="flex justify-between text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 font-mono">
                <span>0 (Good)</span>
                <span>100 (Satisfactory)</span>
                <span>200 (Moderate)</span>
                <span>300 (Poor)</span>
                <span>400 (Very Poor)</span>
                <span>500 (Severe)</span>
              </div>
            ) : (
              <div className="flex justify-between text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 font-mono">
                <span>0 (Good)</span>
                <span>100 (Mod)</span>
                <span>150 (USG)</span>
                <span>200 (Unhealthy)</span>
                <span>300 (V.Unhealthy)</span>
                <span>500+ (Hazardous)</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Health Advisory & Methodology Notice */}
        <div className="max-w-md space-y-3 lg:border-l lg:border-zinc-200 dark:lg:border-zinc-800 lg:pl-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Atmospheric Inversion:
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                data.weather.inversionRisk === 'Severe'
                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                  : data.weather.inversionRisk === 'High'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {data.weather.inversionRisk} Risk
            </span>
          </div>

          <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed font-medium">
            {currentClassification.healthAdvisory}
          </p>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
            <strong>Sensitive Groups:</strong> {currentClassification.sensitiveGroupAdvisory}
          </p>

          <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-800 text-[11px] text-zinc-500 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{currentClassification.methodologyNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
