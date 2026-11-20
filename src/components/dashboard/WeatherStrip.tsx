import React from 'react';
import { WeatherData } from '@/lib/types';
import { Thermometer, Droplets, Wind, Gauge, Layers, Info } from 'lucide-react';

interface WeatherStripProps {
  weather: WeatherData;
}

export function WeatherStrip({ weather }: WeatherStripProps) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            Meteorological Boundary Layer & Dispersion Telemetry
          </h4>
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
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
          <Gauge className="w-4 h-4 text-purple-500 shrink-0" />
          <div>
            <div className="text-zinc-400 font-medium">Pressure</div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100">{weather.atmosphericPressureHpa} hPa</div>
          </div>
        </div>
      </div>

      <div className="text-xs text-zinc-600 dark:text-zinc-300 bg-white/60 dark:bg-zinc-800/40 p-2.5 rounded-lg flex items-start gap-2">
        <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          <strong>Why this matters for winter smog:</strong> {weather.inversionExplanation}
        </span>
      </div>
    </div>
  );
}
