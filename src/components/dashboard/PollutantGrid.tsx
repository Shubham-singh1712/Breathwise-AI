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
          <h3 className="text-base sm:text-lg font-bold text-white font-sans">
            Real-Time Pollutant Breakdown & Health Thresholds
          </h3>
          <p className="text-xs text-slate-400">
            Measured concentrations compared against WHO 24-hour limits and national guidelines. Missing sensors are flagged explicitly without substituting zero.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" /> Safe
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 ml-1" /> Elevated
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 ml-1" /> Hazardous
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-slate-600 ml-1" /> Offline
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
              className={`rounded-2xl border p-5 transition-all shadow-xl flex flex-col justify-between ${
                isAvailable
                  ? 'border-white/10 bg-[#0e1633]/80 hover:border-blue-500/40 hover:bg-[#121c40]'
                  : 'border-dashed border-white/10 bg-[#090e24]/50 opacity-70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs uppercase font-mono font-bold tracking-wider text-blue-400">
                      {item.code}
                    </span>
                    <h4 className="text-sm font-semibold text-white">
                      {item.name}
                    </h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      !isAvailable
                        ? 'bg-slate-800 text-slate-400'
                        : item.status === 'hazardous'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : item.status === 'elevated'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {!isAvailable ? 'Offline' : item.status}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-white font-mono">
                    {formatted.displayValue}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {item.unit}
                  </span>
                </div>

                {isAvailable && ratioToWho !== null && (
                  <div className="mt-2 text-xs">
                    {exceedsWho ? (
                      <span className="text-amber-400 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {ratioToWho}x WHO 24h limit ({item.whoStandard24h} {item.unit})
                      </span>
                    ) : (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Within WHO guidelines (&le;{item.whoStandard24h} {item.unit})
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 text-[11px] text-slate-400 leading-tight">
                {item.healthImpact}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
