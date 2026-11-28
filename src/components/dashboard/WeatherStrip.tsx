import React from 'react';
import { WeatherData } from '@/lib/types';
import { Thermometer, Droplets, Wind, Gauge, CloudRain, Sun, Info, AlertCircle } from 'lucide-react';

interface WeatherStripProps {
  weather: WeatherData;
}

export function WeatherStrip({ weather }: WeatherStripProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0e1633]/80 p-5 space-y-4 text-white shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-amber-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 font-mono">
            Meteorological & Boundary Layer Dynamics
          </h4>
          {weather.weatherConditionLabel && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/40 font-semibold">
              {weather.weatherConditionLabel}
            </span>
          )}
        </div>
        <div className="text-xs text-slate-400">
          Inversion Risk:{' '}
          <span
            className={`font-semibold ${
              weather.inversionRisk === 'Severe'
                ? 'text-rose-400'
                : weather.inversionRisk === 'High'
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {weather.inversionRisk}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="flex items-center gap-2.5 bg-[#121c40] p-3 rounded-xl border border-white/10">
          <Thermometer className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <div className="text-slate-400 font-medium">Temperature</div>
            <div className="font-bold text-white text-sm">{weather.temperatureC}°C</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-[#121c40] p-3 rounded-xl border border-white/10">
          <Droplets className="w-4 h-4 text-cyan-400 shrink-0" />
          <div>
            <div className="text-slate-400 font-medium">Humidity</div>
            <div className="font-bold text-white text-sm">{weather.humidityPercent}%</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-[#121c40] p-3 rounded-xl border border-white/10">
          <Wind className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <div className="text-slate-400 font-medium">Surface Wind</div>
            <div className="font-bold text-white text-sm">
              {weather.windSpeedKmh} km/h <span className="font-normal text-slate-400 font-mono">({weather.windDirectionCompass})</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-[#121c40] p-3 rounded-xl border border-white/10">
          <CloudRain className="w-4 h-4 text-indigo-400 shrink-0" />
          <div>
            <div className="text-slate-400 font-medium">Precip. Chance</div>
            <div className="font-bold text-white text-sm">{weather.precipitationProbabilityPercent || 0}%</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-[#121c40] p-3 rounded-xl border border-white/10">
          <Gauge className="w-4 h-4 text-purple-400 shrink-0" />
          <div>
            <div className="text-slate-400 font-medium">Pressure</div>
            <div className="font-bold text-white text-sm">{weather.atmosphericPressureHpa} hPa</div>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#121c40]/70 border border-blue-500/20 p-3 text-xs text-slate-300 flex items-start gap-2">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-semibold text-white">Atmospheric Inversion Physics: </span>
          <span>{weather.inversionExplanation}</span>
        </div>
      </div>
    </div>
  );
}
