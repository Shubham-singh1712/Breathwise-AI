'use client';

import React from 'react';
import { AirQualityData } from '@/lib/types';
import { PollutantGrid } from '../dashboard/PollutantGrid';
import { WeatherStrip } from '../dashboard/WeatherStrip';
import { AQIScaleId, AQI_SCALES } from '@/lib/aqi-classification';
import { 
  TrendingUp, 
  Layers, 
  Info,
  Sparkles
} from 'lucide-react';

interface AirQualityDetailSectionProps {
  airQuality: AirQualityData;
  activeScale: AQIScaleId;
  onScaleChange: (scale: AQIScaleId) => void;
  onAskAIWithPrompt: (prompt: string) => void;
}

export function AirQualityDetailSection({
  airQuality,
  activeScale,
  onScaleChange,
  onAskAIWithPrompt,
}: AirQualityDetailSectionProps) {
  const scaleInfo = AQI_SCALES[activeScale] || AQI_SCALES.in_cpcb;
  const currentClassification = airQuality.scales[activeScale] || airQuality.scales.us_epa;

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto text-white">
      {/* Header */}
      <div className="space-y-2 border-b border-white/10 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
              Atmospheric Telemetry & Meteorology
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white font-sans">
              Air Monitors & In-Depth Telemetry
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Live pollutant concentrations, WHO threshold comparisons, and meteorological boundary layer dynamics for {airQuality.locationName}.
            </p>
          </div>

          {/* Scale Switcher Pill */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#0e1633] border border-blue-500/25 text-xs font-semibold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onScaleChange('in_cpcb')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeScale === 'in_cpcb'
                  ? 'bg-blue-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🇮🇳 Indian CPCB
            </button>
            <button
              type="button"
              onClick={() => onScaleChange('us_epa')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeScale === 'us_epa'
                  ? 'bg-blue-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              US EPA
            </button>
            <button
              type="button"
              onClick={() => onScaleChange('eu_eaqi')}
              className={`px-3 py-1.5 rounded-xl transition ${
                activeScale === 'eu_eaqi'
                  ? 'bg-blue-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              European
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Scale Comparison Card */}
      <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <h2 className="text-base font-bold text-white font-sans">
              Active Standard: {scaleInfo.name}
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Observation: {airQuality.freshness?.label || 'Recent'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[#121c40] border border-white/10">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block font-mono">
              Indian CPCB NAQI
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white font-sans">
                {airQuality.scales.in_cpcb.value}
              </span>
              <span className="text-xs font-semibold text-amber-400">
                {airQuality.scales.in_cpcb.category}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Computed via official sub-index criteria
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#121c40] border border-white/10">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block font-mono">
              US EPA AQI
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white font-sans">
                {airQuality.scales.us_epa.value}
              </span>
              <span className="text-xs font-semibold text-amber-400">
                {airQuality.scales.us_epa.category}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Clean Air Act standard scale
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#121c40] border border-white/10">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block font-mono">
              European EAQI
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white font-sans">
                {airQuality.scales.eu_eaqi ? airQuality.scales.eu_eaqi.value : '—'}
              </span>
              <span className="text-xs font-semibold text-amber-400">
                {airQuality.scales.eu_eaqi ? airQuality.scales.eu_eaqi.category : 'N/A'}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              EEA short-term band standard
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#121c40]/70 border border-blue-500/20 text-xs text-slate-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <span>
            <strong>Scientific Methodology:</strong> {currentClassification.methodologyNote}
          </span>
        </div>
      </div>

      {/* Pollutant Breakdown Grid */}
      <PollutantGrid pollutants={airQuality.pollutants} activeScaleName={scaleInfo.name} />

      {/* Meteorological Conditions */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-white font-sans">
          Atmospheric & Meteorological Conditions
        </h2>
        <WeatherStrip weather={airQuality.weather} />
      </div>

      {/* Atmospheric Dispersion Forecast Trend (24h) */}
      {airQuality.hourlyForecast && airQuality.hourlyForecast.length > 0 && (
        <div className="rounded-3xl border border-white/10 bg-[#0e1633]/80 p-6 sm:p-7 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <h3 className="text-base font-bold text-white font-sans">
                Atmospheric Dispersion Trend (Next 24 Hours)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">
              Simulated dispersion trajectory • Distinct from observed telemetry
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-1">
            {airQuality.hourlyForecast.slice(0, 8).map((pt, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl border border-white/10 bg-[#121c40]/70 flex flex-col items-center justify-between text-center"
              >
                <span className="text-[11px] font-mono font-semibold text-slate-400">{pt.time}</span>
                <span className="text-xl font-bold text-white my-1">
                  {pt.aqi}
                </span>
                <span className="text-[10px] text-slate-400 truncate w-full">{pt.severity}</span>
                {pt.pm25 !== null && pt.pm25 !== undefined && (
                  <span className="text-[10px] text-blue-400 font-mono mt-1">PM2.5: {pt.pm25}</span>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => onAskAIWithPrompt(`Based on the 24-hour dispersion trend, what is the safest hour for outdoor errands today?`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI: Best hours for outdoor errands</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
