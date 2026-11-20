import React from 'react';
import { AirQualityData } from '@/lib/types';
import { getAQIColor, getSeverityDescription } from '@/lib/aqi-utils';
import { AlertCircle, ShieldAlert, Wind, Clock } from 'lucide-react';

interface AQICardProps {
  data: AirQualityData;
  onOpenAssistantWithPrompt?: (prompt: string) => void;
}

export function AQICard({ data }: AQICardProps) {
  const colors = getAQIColor(data.aqi);
  const healthDesc = getSeverityDescription(data.severity);

  // Calculate percentage of 500 for the visual gauge
  const progressPercent = Math.min(Math.round((data.aqi / 500) * 100), 100);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm transition-all p-6 sm:p-8">
      {/* Subtle background ambient tint */}
      <div className={`absolute top-0 right-0 w-96 h-96 bg-gradient-to-br ${colors.gradient} rounded-full blur-3xl pointer-events-none opacity-40`} />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Metric & Severity */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.badgeBg} border ${colors.border}`}>
              <ShieldAlert className="w-3.5 h-3.5" />
              {data.severity}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Updated {new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className="flex items-baseline gap-4">
            <span className="text-5xl sm:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              {data.aqi}
            </span>
            <div className="flex flex-col">
              <span className="text-xs uppercase font-bold tracking-wider text-zinc-400 dark:text-zinc-500">
                US EPA Air Quality Index
              </span>
              <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                Dominant: <strong className="text-zinc-900 dark:text-zinc-100">{data.dominantPollutant}</strong>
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
            <div className="flex justify-between text-[10px] text-zinc-400 dark:text-zinc-500 mt-1 font-mono">
              <span>0 (Good)</span>
              <span>100 (Mod)</span>
              <span>200 (Unhealthy)</span>
              <span>300 (V.Unhealthy)</span>
              <span>500+ (Hazardous)</span>
            </div>
          </div>
        </div>

        {/* Right: Technical atmospheric summary & Inversion Tag */}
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

          <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {healthDesc}
          </p>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
            &ldquo;{data.summary}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}
