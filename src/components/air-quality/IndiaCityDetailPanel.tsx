'use client';

import React from 'react';
import { CpcbStationObservation } from '@/lib/types-cpcb';
import { WeatherData } from '@/lib/types';
import { getCpcbCategoryColors } from './IndiaCityCardsStrip';
import { Activity, Clock, Info, MapPin, ShieldAlert, Sparkles, Wind } from 'lucide-react';

interface IndiaCityDetailPanelProps {
  station: CpcbStationObservation;
  allStations: CpcbStationObservation[];
  onSelectStationId: (stationId: string) => void;
  weather?: WeatherData;
  onAskAI?: (prompt: string) => void;
}

type CanonicalPollutant = 'PM2.5' | 'PM10' | 'NO2' | 'O3' | 'SO2' | 'CO';

const POLLUTANT_META: Record<
  CanonicalPollutant,
  {
    name: string;
    unit: string;
    measurementKeys: string[];
    subIndexKey: 'pm25' | 'pm10' | 'no2' | 'o3' | 'so2' | 'co';
    summary: string;
  }
> = {
  'PM2.5': {
    name: 'Fine Particulate Matter',
    unit: 'µg/m³',
    measurementKeys: ['PM2.5', 'pm25'],
    subIndexKey: 'pm25',
    summary: 'Inhalable combustion & secondary particles (<2.5 µm) that penetrate deep into airways.',
  },
  PM10: {
    name: 'Coarse Particulate Matter',
    unit: 'µg/m³',
    measurementKeys: ['PM10', 'pm10'],
    subIndexKey: 'pm10',
    summary: 'Road dust, construction particles, and smoke (<10 µm) irritating upper airways.',
  },
  NO2: {
    name: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    measurementKeys: ['NO2', 'no2'],
    subIndexKey: 'no2',
    summary: 'Traffic and fuel-combustion gas linked to airway inflammation near busy corridors.',
  },
  O3: {
    name: 'Ground-Level Ozone',
    unit: 'µg/m³',
    measurementKeys: ['OZONE', 'O3', 'o3'],
    subIndexKey: 'o3',
    summary: 'Photochemical oxidant formed in sunlight from NOx and VOCs; peaks in afternoon heat.',
  },
  SO2: {
    name: 'Sulfur Dioxide',
    unit: 'µg/m³',
    measurementKeys: ['SO2', 'so2'],
    subIndexKey: 'so2',
    summary: 'Industrial & fossil-fuel combustion gas that can irritate sensitive respiratory tracts.',
  },
  CO: {
    name: 'Carbon Monoxide',
    unit: 'mg/m³',
    measurementKeys: ['CO', 'co'],
    subIndexKey: 'co',
    summary: 'Incomplete combustion gas concentrated along congested roadways and enclosed spaces.',
  },
};

function getCautiousGuidance(category: string | null | undefined, aqi: number | null): {
  guidance: string;
  immediateActions: string[];
} {
  const cat = (category || '').toLowerCase();
  if (aqi === null) {
    return {
      guidance:
        'Station AQI is currently unavailable. Avoid assuming clean air without a recent verified observation.',
      immediateActions: [
        'Check another nearby monitoring station if available.',
        'Use local visual haze and symptom awareness cautiously.',
      ],
    };
  }
  if (cat.includes('good') || aqi <= 50) {
    return {
      guidance:
        'Minimal air-quality impact expected for most individuals under standard CPCB Good conditions.',
      immediateActions: [
        'Suitable window for outdoor activity and natural cross-ventilation.',
        'Sensitive individuals should still follow their usual clinician guidance.',
      ],
    };
  }
  if (cat.includes('satisfactory') || aqi <= 100) {
    return {
      guidance:
        'Generally acceptable air quality; unusually sensitive individuals may notice mild discomfort.',
      immediateActions: [
        'Prefer less traffic-congested routes for outdoor exercise.',
        'Monitor updates if afternoon dust or evening inversion builds.',
      ],
    };
  }
  if (cat.includes('moderate') || aqi <= 200) {
    return {
      guidance:
        'May cause breathing discomfort to people with lung or heart sensitivities, children, and older adults.',
      immediateActions: [
        'Reduce prolonged vigorous exertion near busy roadways.',
        'Consider keeping windows closed during peak traffic hours.',
      ],
    };
  }
  if (cat === 'poor' || (aqi > 200 && aqi <= 300)) {
    return {
      guidance:
        'May cause breathing discomfort on prolonged exposure and greater strain for sensitive groups.',
      immediateActions: [
        'Shift strenuous workouts indoors; wear a well-fitted N95/FFP2 respirator outdoors.',
        'Use HEPA indoor air filtration if available and limit roadside exposure.',
      ],
    };
  }
  if (cat.includes('very poor') || aqi <= 400) {
    return {
      guidance:
        'Elevated respiratory risk on prolonged exposure, especially for sensitive households.',
      immediateActions: [
        'Avoid outdoor exertion; keep windows sealed against outdoor smoke/dust.',
        'Run HEPA filtration indoors and prioritize N95/FFP2 protection if commuting.',
      ],
    };
  }
  return {
    guidance:
      'Severe pollution levels may affect healthy individuals as well as sensitive groups.',
    immediateActions: [
      'Stay indoors as much as possible with doors and windows sealed.',
      'Use HEPA filtration if available and avoid non-essential outdoor travel.',
    ],
  };
}

export function IndiaCityDetailPanel({
  station,
  allStations,
  onSelectStationId,
  weather,
  onAskAI,
}: IndiaCityDetailPanelProps) {
  const colors = getCpcbCategoryColors(station.aqiCategory, station.aqiValue);
  const { guidance, immediateActions } = getCautiousGuidance(station.aqiCategory, station.aqiValue);
  const aqiPct = station.aqiValue !== null ? Math.min(100, Math.max(0, (station.aqiValue / 500) * 100)) : 0;

  const orderedPollutants: CanonicalPollutant[] = ['PM2.5', 'PM10', 'NO2', 'O3', 'SO2', 'CO'];

  return (
    <div className="space-y-5">
      {/* Multi-station Selector (never averaged) */}
      {allStations.length > 1 && (
        <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/80 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[#9BAF9C]">
              Monitoring Stations in {station.city} ({allStations.length})
            </span>
            <span className="text-[11px] text-[#78A8CE]">
              Single-station telemetry shown (never averaged across stations)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allStations.map((st) => {
              const active = st.stationId === station.stationId;
              return (
                <button
                  key={st.stationId}
                  type="button"
                  onClick={() => onSelectStationId(st.stationId)}
                  className={`rounded-xl border px-3 py-1.5 text-xs transition ${
                    active
                      ? 'border-[#477B60] bg-[#10231D] text-[#F0EFE6] font-semibold'
                      : 'border-[#F0EFE6]/10 bg-[#0B1420] text-[#9BAF9C] hover:border-[#477B60]/50'
                  }`}
                >
                  {st.stationName} · AQI {st.aqiValue ?? 'N/A'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main AQI & Health Guidance Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/90 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#78A8CE]">
                <MapPin className="w-3.5 h-3.5" />
                <span>
                  {station.city}, {station.state}
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F0EFE6]">
                {station.stationName}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9BAF9C]">
                <span>Agency: {station.operatingAgency || 'CPCB / State PCB'}</span>
                <span>Source: {station.provider}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {station.observationTimestamp && station.observationTimestamp !== 'unknown'
                    ? new Date(station.observationTimestamp).toLocaleString('en-IN')
                    : 'Timestamp unavailable'}
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className={`text-4xl sm:text-5xl font-bold font-mono ${colors.accent}`}>
                {station.aqiValue ?? '—'}
              </div>
              <span
                className={`mt-1 inline-block rounded-lg border px-2.5 py-0.5 text-xs font-mono uppercase ${colors.badge}`}
              >
                {station.aqiCategory || 'Unavailable'}
              </span>
            </div>
          </div>

          {/* CPCB 6-Category Scale Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#9BAF9C]">
              <span>Indian NAQI Scale (0–500)</span>
              <span>Dominant: {station.dominantPollutant || 'Unavailable'}</span>
            </div>
            <div className="relative h-3 rounded-full overflow-hidden grid grid-cols-6 bg-[#080D12]">
              <div className="bg-[#477B60]" title="Good (0-50)" />
              <div className="bg-[#76A347]" title="Satisfactory (51-100)" />
              <div className="bg-[#D9B675]" title="Moderate (101-200)" />
              <div className="bg-[#D97A3E]" title="Poor (201-300)" />
              <div className="bg-[#C84B4B]" title="Very Poor (301-400)" />
              <div className="bg-[#A8385D]" title="Severe (401-500)" />
            </div>
            {station.aqiValue !== null && (
              <div className="relative h-2">
                <div
                  className="absolute -top-1 w-2.5 h-2.5 rounded-full bg-[#F0EFE6] border border-[#080D12] -translate-x-1/2"
                  style={{ left: `${aqiPct}%` }}
                />
              </div>
            )}
            <p className="text-[11px] text-[#9BAF9C]">
              {station.complianceNote} Freshness: <strong className="uppercase">{station.freshnessStatus}</strong>.
            </p>
          </div>

          {/* Weather & Cautious Ventilation Context */}
          {weather && (
            <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/70 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#78A8CE] font-semibold">
                <Wind className="w-4 h-4" />
                <span>Ambient Weather Context</span>
              </div>
              <div className="flex flex-wrap gap-4 font-mono text-[#F0EFE6]">
                <span>{weather.temperatureC}°C</span>
                <span>RH {weather.humidityPercent}%</span>
                <span>Wind {weather.windSpeedKmh} km/h</span>
              </div>
              <p className="w-full text-[11px] text-[#9BAF9C]">
                Ventilation caution: open windows only when outdoor AQI is low and indoor pollutant sources (cooking, incense) require dilution.
              </p>
            </div>
          )}
        </div>

        {/* Non-Diagnostic Health Guidance & Immediate Actions */}
        <div className="lg:col-span-5 rounded-3xl border border-[#477B60]/30 bg-[#10231D]/55 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9BAF9C]">
              <ShieldAlert className="w-4 h-4 text-[#D9B675]" />
              <span>Cautious Exposure Guidance (Non-Diagnostic)</span>
            </div>
            <p className="text-sm leading-relaxed text-[#F0EFE6]">{guidance}</p>
            <ul className="space-y-2 text-xs text-[#9BAF9C]">
              {immediateActions.map((act) => (
                <li key={act} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#477B60] shrink-0" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>

          {onAskAI && (
            <button
              type="button"
              onClick={() =>
                onAskAI(
                  `Explain the current CPCB reading of ${station.aqiValue ?? 'unavailable'} (${station.aqiCategory ?? 'unknown'}) at ${station.stationName}, ${station.city} where dominant pollutant is ${station.dominantPollutant ?? 'unknown'}. Give practical non-diagnostic precautions.`
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477B60] hover:bg-[#3d6b53] px-4 py-2.5 text-xs font-semibold text-white transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI About {station.city} Station</span>
            </button>
          )}
        </div>
      </div>

      {/* Scientific 6-Pollutant Matrix */}
      <div className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/90 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#9BAF9C]">
              Active Pollutant Breakdown
            </span>
            <h3 className="font-serif text-lg font-bold text-[#F0EFE6]">
              Observed Concentrations & Locally Calculated NAQI Sub-Indices
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#9BAF9C]">
            <Info className="w-3.5 h-3.5 text-[#78A8CE]" />
            Sub-indices are computed locally from station concentrations using CPCB breakpoints; missing pollutants stay marked Unavailable.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {orderedPollutants.map((code) => {
            const meta = POLLUTANT_META[code];
            const measurementKey = meta.measurementKeys.find(
              (k) => station.pollutantMeasurements?.[k] !== undefined
            );
            const measurement = measurementKey ? station.pollutantMeasurements[measurementKey] : undefined;
            const subIndexVal = station.pollutantSubIndices?.[meta.subIndexKey];
            const isDominant =
              station.dominantPollutant === code ||
              (code === 'O3' && station.dominantPollutant === 'OZONE');

            return (
              <div
                key={code}
                className={`rounded-2xl border p-4 space-y-2 ${
                  isDominant
                    ? 'border-[#D9B675]/50 bg-[#D9B675]/5'
                    : 'border-[#F0EFE6]/10 bg-[#080D12]/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#F0EFE6]">{code}</span>
                    <span className="ml-2 text-[11px] text-[#9BAF9C]">{meta.name}</span>
                  </div>
                  {isDominant && (
                    <span className="rounded-md bg-[#D9B675]/20 px-1.5 py-0.5 text-[10px] font-mono text-[#D9B675]">
                      Dominant
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <span className="text-2xl font-bold font-mono text-[#F0EFE6]">
                      {measurement?.avg !== null && measurement?.avg !== undefined
                        ? measurement.avg
                        : 'Unavailable'}
                    </span>
                    {measurement?.avg !== null && measurement?.avg !== undefined && (
                      <span className="ml-1 text-[11px] font-mono text-[#9BAF9C]">
                        {measurement.unit || meta.unit}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-[#9BAF9C]">
                      {subIndexVal !== undefined ? 'Locally calculated sub-index' : 'Sub-index'}
                    </div>
                    <div className="text-xs font-mono font-semibold text-[#78A8CE] flex items-center justify-end gap-1">
                      <Activity className="w-3 h-3" />
                      {subIndexVal !== undefined ? subIndexVal : 'Unavailable'}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-[#9BAF9C]">{meta.summary}</p>

                <div className="pt-1 border-t border-[#F0EFE6]/10 flex items-center justify-between text-[10px] font-mono text-[#9BAF9C]">
                  <span className="truncate max-w-[160px]">{station.stationName}</span>
                  <span>
                    {station.observationTimestamp && station.observationTimestamp !== 'unknown'
                      ? new Date(station.observationTimestamp).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
