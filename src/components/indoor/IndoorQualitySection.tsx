
'use client';

import React, { useState } from 'react';
import { AirQualityData, IndoorVentilationWindow } from '@/lib/types';
import { INDOOR_ADVICE_DATABASE } from '@/lib/mock-data';
import {
  Home,
  Wind,
  Clock,
  AlertCircle,
  CheckCircle2,
  Gauge,
  Sparkles,
  ShieldAlert,
  SunMedium,
  ArrowRight
} from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

interface IndoorQualitySectionProps {
  airQuality: AirQualityData;
  stationContext?: CpcbStationObservation | null;
  onAskAIWithPrompt: (question: string) => void;
}

export function IndoorQualitySection({ airQuality, stationContext, onAskAIWithPrompt }: IndoorQualitySectionProps) {
  const { profile } = useProfile();
  const [filterType, setFilterType] = useState<string>('all');

  const activeAqi = stationContext?.aqiValue ?? airQuality.aqi;
  const forecastPoints = airQuality.forecastHourly ?? [];
  const forecastSlotAqi = (startHour: number, endHour: number, fallbackFactor: number) => {
    const matching = forecastPoints.filter((pt) => {
      const hour = new Date(pt.timeIso).getHours();
      return !Number.isNaN(hour) && hour >= startHour && hour < endHour;
    });
    const values = matching
      .map((pt) => pt.cpcbAqi ?? pt.usAqi)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (values.length > 0) {
      return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
    }
    return Math.min(Math.round(activeAqi * fallbackFactor), 500);
  };

  const ventilationSchedule: IndoorVentilationWindow[] = [
    {
      timeSlot: '06:00 AM – 10:30 AM',
      suitability: 'avoid',
      reason: 'Nocturnal boundary layer inversion traps morning traffic soot and heating smoke at ground level.',
      estimatedOutdoorAqi: forecastSlotAqi(6, 11, 1.15),
    },
    {
      timeSlot: '11:00 AM – 01:00 PM',
      suitability: 'caution',
      reason: 'Atmospheric boundary layer begins expanding as sunlight warms the urban surface.',
      estimatedOutdoorAqi: forecastSlotAqi(11, 13, 0.95),
    },
    {
      timeSlot: '01:00 PM – 03:00 PM',
      suitability: 'recommended',
      reason: 'Optimal micro-flush window. Solar convective mixing reaches peak depth, diluting particulate concentrations.',
      estimatedOutdoorAqi: forecastSlotAqi(13, 15, 0.8),
    },
    {
      timeSlot: '03:30 PM – 06:00 PM',
      suitability: 'caution',
      reason: 'Surface cooling initiates evening thermal capping; particulate buildup begins.',
      estimatedOutdoorAqi: forecastSlotAqi(15, 18, 1.0),
    },
    {
      timeSlot: '06:30 PM – 11:00 PM',
      suitability: 'avoid',
      reason: 'Evening rush hour emissions trapped by descending cold air pool.',
      estimatedOutdoorAqi: forecastSlotAqi(18, 23, 1.2),
    },
  ];

  const filteredAdvice = INDOOR_ADVICE_DATABASE.filter((item) => {
    if (filterType === 'all') return true;
    if (filterType === 'sensor-dependent') return item.sensorDependent;
    if (filterType === 'general') return !item.sensorDependent;
    return item.type === filterType;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl mx-auto text-white">
      {/* Header Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Home className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
                Indoor Sanctuary Protocol
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white font-sans tracking-tight">
                Indoor Air Quality & Micro-Ventilation
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Estimate ventilation timing from outdoor conditions; indoor PM2.5 and CO2 values are not measured without a compatible sensor.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAskAIWithPrompt('How do I build an effective DIY air purifier or optimize my HEPA filter placement in the bedroom?')}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-2xl bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-500/30"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI Purifier Guidance</span>
            </button>
          </div>
        </div>

        {/* Scientific Rigor / Sensor Distinction */}
        <div className="mt-5 p-4 rounded-2xl bg-[#121c40]/80 border border-blue-500/20 flex items-start gap-3 text-xs text-slate-200">
          <Gauge className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Scientific Rigor Guarantee:</strong> We explicitly distinguish between <em>universal physical principles</em> (such as diurnal thermal boundary ventilation cycles) and recommendations that <em>strictly require in-home sensor telemetry</em> (such as optical PM2.5 laser counters or NDIR CO2 monitors). Look for the <strong>Sensor-Dependent</strong> badge below.
          </div>
        </div>
      </div>

      {/* Diurnal Micro-Ventilation Timetable */}
      <div className="bg-[#0e1633]/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <SunMedium className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold text-white font-sans">
              Diurnal Micro-Ventilation Windows (Thermal Inversion Cycle)
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Current Outdoor AQI: <strong className="text-white">{airQuality.aqi}</strong>
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          During winter thermal inversions, opening windows in early morning floods your living space with toxic combustion aerosols trapped near ground level. If indoor air feels stale or CO2 climbs, strictly limit cross-ventilation to the <strong>Midday Convective Mixing Window</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          {ventilationSchedule.map((slot, sIdx) => {
            const isRec = slot.suitability === 'recommended';
            const isCaution = slot.suitability === 'caution';
            return (
              <div
                key={sIdx}
                className={`rounded-2xl p-4 border flex flex-col justify-between transition-all ${isRec
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
                    : isCaution
                      ? 'bg-amber-950/40 border-amber-500/40 text-amber-100'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-100'
                  }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono font-bold">
                    <span>{slot.timeSlot}</span>
                  </div>

                  <div className="mt-2.5">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-block ${isRec
                          ? 'bg-emerald-500 text-slate-950'
                          : isCaution
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-rose-500 text-white'
                        }`}
                    >
                      {slot.suitability === 'recommended' ? '✓ Micro-Flush (10m)' : slot.suitability === 'caution' ? 'Caution' : '✗ Keep Sealed'}
                    </span>
                  </div>

                  <p className="mt-2.5 text-[11px] text-slate-300 leading-snug">
                    {slot.reason}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-white/10 text-[10px] text-slate-400 font-mono">
                  Estimated outdoor-AQI proxy: ~{slot.estimatedOutdoorAqi} — not a measured indoor reading
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Advice Filters */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1 no-scrollbar">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-2xl font-semibold transition ${filterType === 'all'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-[#121c40] text-slate-300 hover:bg-[#182658] border border-white/10'
            }`}
        >
          All Guidance ({INDOOR_ADVICE_DATABASE.length})
        </button>
        <button
          onClick={() => setFilterType('sensor-dependent')}
          className={`px-4 py-2 rounded-2xl font-semibold transition ${filterType === 'sensor-dependent'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-[#121c40] text-slate-300 hover:bg-[#182658] border border-white/10'
            }`}
        >
          Sensor-Dependent Advice Only
        </button>
        <button
          onClick={() => setFilterType('general')}
          className={`px-4 py-2 rounded-2xl font-semibold transition ${filterType === 'general'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-[#121c40] text-slate-300 hover:bg-[#182658] border border-white/10'
            }`}
        >
          General Physical Principles
        </button>
      </div>

      {/* Indoor Advice Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredAdvice.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl border border-white/10 bg-[#0e1633]/85 p-6 shadow-2xl flex flex-col justify-between transition-all hover:border-blue-500/30"
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400">
                  {item.type.replace('_', ' ')}
                </span>
                {item.sensorDependent ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800">
                    <Gauge className="w-3 h-3" /> Sensor-Dependent
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800">
                    <CheckCircle2 className="w-3 h-3" /> Physical Principle
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold text-white font-sans">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  {item.guidance}
                </p>
              </div>

              {item.sensorDependent && item.sensorRequirement && (
                <div className="p-3 rounded-2xl bg-[#121c40] border border-cyan-500/30 text-xs text-cyan-200 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-cyan-400" />
                    Required Hardware Telemetry:
                  </div>
                  <div className="text-[11px] text-cyan-300">
                    {item.sensorRequirement}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 font-mono">
                  Practical Household Protocol:
                </span>
                <ul className="space-y-1">
                  {item.tips.map((tip, tIdx) => (
                    <li key={tIdx} className="text-xs text-slate-300 flex items-start gap-2">
                      <span className="text-blue-400 font-bold shrink-0">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-3.5 border-t border-white/10 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Pollution Abatement: <strong className="text-white">{item.efficacy}</strong>
              </span>
              <button
                type="button"
                onClick={() => onAskAIWithPrompt(`How should I apply the protocol "${item.title}" in my home?`)}
                className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
              >
                <span>Ask AI Details</span>
                <Sparkles className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
