import React from 'react';
import { AirQualityData } from '@/lib/types';
import { ShieldCheck, Bike, Home, Sparkles, ArrowRight, Wind } from 'lucide-react';

interface QuickActionCardsProps {
  airQuality: AirQualityData;
  onNavigateTab: (tab: 'dashboard' | 'profile' | 'assistant' | 'action-plan' | 'indoor') => void;
  onAskAIWithPrompt: (question: string) => void;
}

export function QuickActionCards({
  airQuality,
  onNavigateTab,
  onAskAIWithPrompt,
}: QuickActionCardsProps) {
  const isSevere = airQuality.aqi > 150;
  const isModerate = airQuality.aqi > 50 && airQuality.aqi <= 150;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          Today&apos;s Immediate Recommendations & Quick Actions
        </h3>
        <button
          onClick={() => onNavigateTab('action-plan')}
          className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
        >
          View Full Action Plan <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Outdoor Exertion */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Outdoor Exposure</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  isSevere ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {isSevere ? 'STRICT CAUTION' : isModerate ? 'MODERATE' : 'SAFE'}
              </span>
            </div>
            <h4 className="mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isSevere ? 'Suspend Outdoor Aerobics' : 'Optimal Exercise Hours'}
            </h4>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isSevere
                ? 'High particulate concentrations penetrate deep into lung tissue during heavy breathing. Move running or workouts indoors.'
                : 'Plan outdoor exercise between 12:00 PM and 3:00 PM when solar warming dilutes the morning inversion.'}
            </p>
          </div>
          <button
            onClick={() => onAskAIWithPrompt('Is it safe for me to jog or exercise outside today given the current AQI?')}
            className="mt-4 inline-flex items-center justify-between text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-2 rounded-lg border border-emerald-200/60 dark:border-emerald-800/60 transition"
          >
            <span>Ask AI: Safe exercise guidance</span>
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 2: Commute Optimization */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Commute & Emissions</span>
              <Bike className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h4 className="mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isSevere ? 'Electrified Transit / HVAC Recirculation' : 'Eco-Friendly Transit Window'}
            </h4>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isSevere
                ? 'Avoid open-air two-wheelers and idling road corridors. If driving, set AC to internal cabin recirculation to prevent NO2 intake.'
                : 'Consider public transit or cycling to keep localized emissions low during peak inversion periods.'}
            </p>
          </div>
          <button
            onClick={() => onAskAIWithPrompt('What is the lowest-emission and healthiest way to commute in current smog?')}
            className="mt-4 inline-flex items-center justify-between text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-2 rounded-lg border border-emerald-200/60 dark:border-emerald-800/60 transition"
          >
            <span>Ask AI: Commute alternatives</span>
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 3: Indoor Sanctuary */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Indoor Sanctuary</span>
              <Home className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h4 className="mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isSevere ? 'Seal Windows & Run HEPA Purifier' : 'Ventilate Midday'}
            </h4>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isSevere
                ? 'Keep windows tightly closed until 1:00 PM. Maintain air cleaner on whisper mode in sleeping quarters to lower indoor PM2.5 below 15 µg/m³.'
                : 'Open windows for 15 minutes during early afternoon to flush indoor CO2 accumulation.'}
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('indoor')}
            className="mt-4 inline-flex items-center justify-between text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-2 rounded-lg border border-emerald-200/60 dark:border-emerald-800/60 transition"
          >
            <span>View Indoor Ventilation Guide</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

