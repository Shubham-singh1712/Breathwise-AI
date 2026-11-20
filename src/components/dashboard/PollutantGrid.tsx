import React from 'react';
import { AirQualityData, PollutantDetail } from '@/lib/types';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { formatPollutantDisplay } from '@/lib/aqi-classification';

interface PollutantGridProps {
  pollutants: AirQualityData['pollutants'];
  activeScaleName?: string;
}

export function PollutantGrid({ pollutants, activeScaleName = 'Standard' }: PollutantGridProps) {
  const pollutantList: PollutantDetail[] = [
    pollutants.pm25,
    pollutants.pm10,
    pollutants.no2,
    pollutants.o3,
    pollutants.so2,
    pollutants.co,
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Real-Time Pollutant Breakdown & Health Thresholds
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Measured concentrations compared against WHO 24-hour limits and national air quality guidelines. Missing sensors are flagged explicitly without substituting zero.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-500 shrink-0">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" /> Safe
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 ml-1" /> Elevated
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-600 ml-1" /> Hazardous
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-zinc-400 ml-1" /> Unavailable
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {pollutantList.map((item) => {
          const isAvailable = item.value !== null && item.value !== undefined;
          const ratioToWho = isAvailable ? Math.round((item.value! / item.whoStandard24h) * 10) / 10 : null;
          const exceedsWho = isAvailable ? item.value! > item.whoStandard24h : false;
          const formatted = formatPollutantDisplay(item.value, item.unit);

          return (
            <div
              key={item.code}
              className={`rounded-xl border p-4 transition-all shadow-sm flex flex-col justify-between ${
                isAvailable
                  ? 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
                  : 'border-dashed border-zinc-300 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs uppercase font-mono font-bold tracking-wider text-zinc-500 dark:text-zinc-400">
                      {item.code}
                    </span>
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      !isAvailable
                        ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                        : item.status === 'hazardous'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : item.status === 'elevated'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {isAvailable ? item.status.toUpperCase() : 'OFFLINE'}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  {isAvailable ? (
                    <>
                      <span className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-50">
                        {item.value}
                      </span>
                      <span className="text-xs text-zinc-500 font-mono">{item.unit}</span>
                      <span
                        className={`ml-auto text-xs font-semibold ${
                          exceedsWho ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {exceedsWho ? `${ratioToWho}× WHO Limit` : 'Within WHO Limit'}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-zinc-500 italic flex items-center gap-1.5 py-1">
                      <AlertCircle className="w-4 h-4 text-zinc-400" />
                      Sensor Telemetry Unavailable
                    </span>
                  )}
                </div>

                {item.subIndex !== undefined && item.subIndex !== null && (
                  <div className="mt-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                    Sub-Index: <strong>{item.subIndex}</strong>
                  </div>
                )}

                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                  {item.healthImpact}
                </p>
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-400">
                <span className="font-semibold text-zinc-500 dark:text-zinc-400">Primary Sources: </span>
                <span>{item.sources.slice(0, 2).join(', ')}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
