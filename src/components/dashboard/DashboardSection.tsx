import React from 'react';
import { AirQualityData } from '@/lib/types';
import { AQICard } from './AQICard';
import { PollutantGrid } from './PollutantGrid';
import { WeatherStrip } from './WeatherStrip';
import { QuickActionCards } from './QuickActionCards';
import { MapPin, Sparkles, RefreshCw } from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';

interface DashboardSectionProps {
  airQuality: AirQualityData;
  isLoading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: 'dashboard' | 'profile' | 'assistant' | 'action-plan' | 'indoor') => void;
  onAskAIWithPrompt: (question: string) => void;
}

export function DashboardSection({
  airQuality,
  isLoading,
  onRefresh,
  onNavigateTab,
  onAskAIWithPrompt,
}: DashboardSectionProps) {
  const { profile } = useProfile();

  // Dynamic greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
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
            Urban Smog & Air Quality Command
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Real-time winter dispersion dynamics, calibrated exposure guidance, and emission abatement strategies.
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

      {/* Main AQI Card */}
      <AQICard data={airQuality} onOpenAssistantWithPrompt={onAskAIWithPrompt} />

      {/* Weather & Inversion Strip */}
      <WeatherStrip weather={airQuality.weather} />

      {/* Today's Recommended Actions */}
      <QuickActionCards
        airQuality={airQuality}
        onNavigateTab={onNavigateTab}
        onAskAIWithPrompt={onAskAIWithPrompt}
      />

      {/* Pollutant Breakdown Grid */}
      <PollutantGrid pollutants={airQuality.pollutants} />
    </div>
  );
}
