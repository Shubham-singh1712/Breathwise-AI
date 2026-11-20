import React from 'react';
import { AirQualityData } from '@/lib/types';
import { AQICard } from './AQICard';
import { PollutantGrid } from './PollutantGrid';
import { WeatherStrip } from './WeatherStrip';
import { QuickActionCards } from './QuickActionCards';
import { MapPin, Sparkles, RefreshCw, AlertTriangle, TrendingUp } from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';
import { AQIScaleId, AQI_SCALES } from '@/lib/aqi-classification';

interface DashboardSectionProps {
  airQuality: AirQualityData;
  isLoading: boolean;
  activeScale: AQIScaleId;
  onScaleChange: (scale: AQIScaleId) => void;
  onRefresh: () => void;
  onNavigateTab: (tab: 'dashboard' | 'profile' | 'assistant' | 'action-plan' | 'indoor') => void;
  onAskAIWithPrompt: (question: string) => void;
}

export function DashboardSection({
  airQuality,
  isLoading,
  activeScale,
  onScaleChange,
  onRefresh,
  onNavigateTab,
  onAskAIWithPrompt,
}: DashboardSectionProps) {
  const { profile } = useProfile();
  const scaleInfo = AQI_SCALES[activeScale] || AQI_SCALES.in_cpcb;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const isStale = airQuality.freshness?.isStale;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Stale Data Warning Banner (if data is > 2 hours old or from fallback) */}
      {isStale && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Stale Telemetry Notice:</strong> The current readings are {airQuality.freshness.label}. Regional sensor networks may be experiencing brief latency.
            </span>
          </div>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold text-[11px] hover:bg-amber-700 transition shrink-0"
          >
            Force Revalidate
          </button>
        </div>
      )}

      {/* Top Greeting and Location Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-900/10 via-zinc-900/5 to-transparent dark:from-emerald-950/40 dark:via-zinc-900/40 p-5 rounded-2xl border border-emerald-500/10 dark:border-emerald-500/20">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            <span>{getGreeting()}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {airQuality.locationName}
            </span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
            Urban Air Quality Command
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Real-time telemetry configured to <strong>{scaleInfo.name}</strong> with calibrated winter dispersion models.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition shadow-sm disabled:opacity-50"
            title="Refresh current air quality data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{isLoading ? 'Updating...' : 'Refresh'}</span>
          </button>

          <button
            onClick={() => onNavigateTab('assistant')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Consult AI Assistant</span>
          </button>
        </div>
      </div>

      {/* Main AQI Card with scale switching */}
      <AQICard
        data={airQuality}
        activeScale={activeScale}
        onScaleChange={onScaleChange}
        onOpenAssistantWithPrompt={onAskAIWithPrompt}
      />

      {/* Weather Strip (clearly separated from pollution measurements) */}
      <WeatherStrip weather={airQuality.weather} />

      {/* Today's Immediate Recommended Actions */}
      <QuickActionCards
        airQuality={airQuality}
        onNavigateTab={onNavigateTab}
        onAskAIWithPrompt={onAskAIWithPrompt}
      />

      {/* Pollutant Breakdown Grid */}
      <PollutantGrid pollutants={airQuality.pollutants} activeScaleName={scaleInfo.name} />

      {/* Hourly Forecasts Strip (Cleanly distinguished from observed telemetry) */}
      {airQuality.hourlyForecast && airQuality.hourlyForecast.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-zinc-100 dark:border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Atmospheric Dispersion Forecast Trend (Next 24h)
              </h3>
            </div>
            <span className="text-[11px] text-zinc-400">
              Simulation models • Distinct from current telemetry
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
            {airQuality.hourlyForecast.slice(0, 8).map((pt, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex flex-col items-center justify-between text-center"
              >
                <span className="text-[11px] font-mono font-semibold text-zinc-500">{pt.time}</span>
                <span className="text-lg font-bold font-mono text-zinc-900 dark:text-zinc-100 my-1">
                  {pt.aqi}
                </span>
                <span className="text-[10px] text-zinc-400 truncate w-full">{pt.severity}</span>
                {pt.pm25 !== null && pt.pm25 !== undefined && (
                  <span className="text-[10px] text-zinc-400 font-mono mt-1">PM2.5: {pt.pm25}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
