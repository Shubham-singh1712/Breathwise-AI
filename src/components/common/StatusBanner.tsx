import React from 'react';
import { Activity, AlertTriangle, CheckCircle, Database } from 'lucide-react';

interface StatusBannerProps {
  dataSource: {
    type: 'live' | 'demonstration';
    provider: string;
    details: string;
  };
  onSelectScenario: (scenarioKey: string) => void;
  activeScenario?: string;
}

export function StatusBanner({ dataSource, onSelectScenario, activeScenario }: StatusBannerProps) {
  const isDemo = dataSource.type === 'demonstration';

  return (
    <aside aria-label="Data source provenance" className="w-full bg-slate-900 border-b border-slate-800 text-xs py-2 px-4 text-slate-300">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {isDemo ? (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30">
              <AlertTriangle className="w-3.5 h-3.5" />
              DEMONSTRATION MODE
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
              <Activity className="w-3.5 h-3.5 animate-pulse" />
              LIVE TELEMETRY
            </span>
          )}

          <span className="text-slate-300">
            <strong>Source:</strong> {dataSource.provider} —{' '}
            <span className="text-slate-400 hidden sm:inline">{dataSource.details}</span>
          </span>
        </div>

        {/* Quick simulation presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-[11px]">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Database className="w-3 h-3" /> Scenarios:
          </span>
          <button
            type="button"
            onClick={() => onSelectScenario('delhi-winter-smog')}
            className={`px-2 py-0.5 rounded transition ${
              activeScenario === 'delhi-winter-smog'
                ? 'bg-rose-900 text-rose-200 font-bold border border-rose-700'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            Delhi Smog (AQI 382)
          </button>
          <button
            type="button"
            onClick={() => onSelectScenario('salt-lake-winter-inversion')}
            className={`px-2 py-0.5 rounded transition ${
              activeScenario === 'salt-lake-winter-inversion'
                ? 'bg-amber-900 text-amber-200 font-bold border border-amber-700'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            Valley Inversion (AQI 168)
          </button>
          <button
            type="button"
            onClick={() => onSelectScenario('zurich-clean-baseline')}
            className={`px-2 py-0.5 rounded transition ${
              activeScenario === 'zurich-clean-baseline'
                ? 'bg-emerald-900 text-emerald-200 font-bold border border-emerald-700'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            Clean Air (AQI 28)
          </button>
          <button
            type="button"
            onClick={() => onSelectScenario('live')}
            className={`px-2 py-0.5 rounded transition ${
              activeScenario === 'live'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            Fetch Live Sensor
          </button>
        </div>
      </div>
    </aside>
  );
}

