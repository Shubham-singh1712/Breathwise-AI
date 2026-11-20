import React from 'react';
import { WeatherData } from '@/lib/types';
import { Thermometer, Droplets, Wind, Gauge, CloudRain, Sun, Info, AlertCircle } from 'lucide-react';

interface WeatherStripProps {
  weather: WeatherData;
}

export function WeatherStrip({ weather }: WeatherStripProps) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-amber-500" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            Meteorological & Boundary Layer Conditions
          </h4>
          {weather.weatherConditionLabel && (
            <span className="text-xs px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 font-semibold">
              {weather.weatherConditionLabel}
            </span>
          )}
        </div>
        <div className="text-xs text-zinc-500">
          Inversion Risk:{' '}
          <span
            className={`font-semibold ${
              weather.inversionRisk === 'Severe'
                ? 'text-rose-600 dark:text-rose-400'
                : weather.inversionRisk === 'High'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {weather.inversionRisk}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/70 p-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <Thermometer className="w-4 h-4 text-orange-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Temperature</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">{weather.temperatureC}°C</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/70 p-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <Droplets className="w-4 h-4 text-blue-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Humidity</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">{weather.humidityPercent}%</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/70 p-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <Wind className="w-4 h-4 text-teal-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Surface Wind</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">
              {weather.windSpeedKmh} km/h <span className="font-normal text-zinc-400 font-mono">({weather.windDirectionCompass})</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/70 p-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <CloudRain className="w-4 h-4 text-indigo-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Precip. Chance</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">
              {weather.precipitationProbabilityPercent ?? 0}%
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white dark:bg-zinc-800/70 p-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 col-span-2 sm:col-span-1">
          <Gauge className="w-4 h-4 text-purple-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Pressure</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">{weather.atmosphericPressureHpa} hPa</div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs text-zinc-600 dark:text-zinc-300 bg-white/60 dark:bg-zinc-800/40 p-2.5 rounded-lg flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            <strong>Winter Dispersion Dynamic:</strong> {weather.inversionExplanation}
          </span>
        </div>

        {/* Explicit Scientific Notice separating weather from pollution causality */}
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/40 dark:border-amber-900/40 p-2 rounded-lg flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Data Integrity Notice:</strong> Weather conditions govern boundary layer dilution and stagnation, but weather alone never proves whether air is safe or contaminated.
          </span>
        </div>
      </div>
    </div>
  );
}
