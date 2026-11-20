'use client';

import React, { useState } from 'react';
import { AirQualityData, IndoorAdviceItem, IndoorVentilationWindow } from '@/lib/types';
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
  Flame, 
  Flower2, 
  SunMedium 
} from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';

interface IndoorQualitySectionProps {
  airQuality: AirQualityData;
  onAskAIWithPrompt: (question: string) => void;
}

export function IndoorQualitySection({ airQuality, onAskAIWithPrompt }: IndoorQualitySectionProps) {
  const { profile } = useProfile();
  const [filterType, setFilterType] = useState<string>('all');

  const ventilationSchedule: IndoorVentilationWindow[] = [
    {
      timeSlot: '06:00 AM – 10:30 AM',
      suitability: 'avoid',
      reason: 'Nocturnal boundary layer inversion traps morning traffic soot and heating smoke at ground level.',
      estimatedOutdoorAqi: Math.min(Math.round(airQuality.aqi * 1.15), 500),
    },
    {
      timeSlot: '11:00 AM – 01:00 PM',
      suitability: 'caution',
      reason: 'Atmospheric boundary layer begins expanding as sunlight warms the urban surface.',
      estimatedOutdoorAqi: Math.round(airQuality.aqi * 0.95),
    },
    {
      timeSlot: '01:00 PM – 03:00 PM',
      suitability: 'recommended',
      reason: 'Optimal micro-flush window. Solar convective mixing reaches peak depth, diluting particulate concentrations.',
      estimatedOutdoorAqi: Math.round(airQuality.aqi * 0.8),
    },
    {
      timeSlot: '03:30 PM – 06:00 PM',
      suitability: 'caution',
      reason: 'Surface cooling initiates evening thermal capping; particulate buildup begins.',
      estimatedOutdoorAqi: airQuality.aqi,
    },
    {
      timeSlot: '06:30 PM – 11:00 PM',
      suitability: 'avoid',
      reason: 'Evening rush hour emissions trapped by descending cold air pool.',
      estimatedOutdoorAqi: Math.min(Math.round(airQuality.aqi * 1.2), 500),
    },
  ];

  const filteredAdvice = INDOOR_ADVICE_DATABASE.filter((item) => {
    if (filterType === 'all') return true;
    if (filterType === 'sensor-dependent') return item.sensorDependent;
    if (filterType === 'general') return !item.sensorDependent;
    return item.type === filterType;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
              <Home className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                Indoor Air Quality & Sanctuary Management
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Evidence-based protocols to maintain clean indoor air (&lt;15 µg/m³ PM2.5) while preventing CO2 buildup.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAskAIWithPrompt('How do I build an effective DIY air purifier or optimize my HEPA filter placement in the bedroom?')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI Purifier Guidance</span>
            </button>
          </div>
        </div>

        {/* Clear Sensor Telemetry Distinction Banner */}
        <div className="mt-4 p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/60 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
          <Gauge className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <strong>Scientific Rigor Guarantee:</strong> We explicitly distinguish between <em>universal physical principles</em> (such as diurnal thermal boundary ventilation cycles) and recommendations that <em>strictly require in-home sensor telemetry</em> (such as optical PM2.5 laser counters or NDIR CO2 monitors). Look for the <strong>Sensor-Dependent</strong> badge below.
          </div>
        </div>
      </div>

      {/* Diurnal Micro-Ventilation Timetable */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <SunMedium className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Diurnal Micro-Ventilation Schedule (Winter Thermal Inversion Pattern)
            </h2>
          </div>
          <span className="text-xs text-zinc-500">
            Current Outdoor AQI: <strong>{airQuality.aqi}</strong>
          </span>
        </div>

        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          During winter inversions, opening windows at the wrong time floods your living space with toxic combustion aerosols. If indoor air feels stale or CO2 exceeds 1,200 ppm, strictly limit cross-ventilation to the <strong>Midday Convective Window</strong>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
          {ventilationSchedule.map((slot, sIdx) => {
            const isRec = slot.suitability === 'recommended';
            const isCaution = slot.suitability === 'caution';
            return (
              <div
                key={sIdx}
                className={`rounded-xl p-3.5 border flex flex-col justify-between transition-all ${
                  isRec
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                    : isCaution
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                    : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono font-bold">
                    <span className="text-zinc-900 dark:text-zinc-100">{slot.timeSlot}</span>
                  </div>

                  <div className="mt-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-block ${
                        isRec
                          ? 'bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200'
                          : isCaution
                          ? 'bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200'
                          : 'bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-200'
                      }`}
                    >
                      {slot.suitability === 'recommended' ? '✓ Micro-Flush (10m)' : slot.suitability === 'caution' ? 'Caution' : '✗ Keep Windows Sealed'}
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                    {slot.reason}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-zinc-200/50 dark:border-zinc-800 text-[10px] text-zinc-500 font-mono">
                  Est. Outdoor AQI: ~{slot.estimatedOutdoorAqi}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Advice Filters */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-xl font-medium transition ${
            filterType === 'all'
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
          }`}
        >
          All Guidance ({INDOOR_ADVICE_DATABASE.length})
        </button>
        <button
          onClick={() => setFilterType('sensor-dependent')}
          className={`px-3 py-1.5 rounded-xl font-medium transition ${
            filterType === 'sensor-dependent'
              ? 'bg-blue-600 text-white'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Sensor-Dependent Advice Only
        </button>
        <button
          onClick={() => setFilterType('general')}
          className={`px-3 py-1.5 rounded-xl font-medium transition ${
            filterType === 'general'
              ? 'bg-emerald-600 text-white'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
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
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm flex flex-col justify-between transition-all hover:border-emerald-500/40"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs uppercase font-mono font-bold tracking-wider text-zinc-400">
                  {item.type.replace('_', ' ')}
                </span>
                {item.sensorDependent ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
                    <Gauge className="w-3 h-3" /> Sensor-Dependent
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3 h-3" /> General Physical Principle
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.guidance}
                </p>
              </div>

              {/* Sensor Requirement Specification */}
              {item.sensorDependent && item.sensorRequirement && (
                <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-200 space-y-1">
                  <div className="font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-blue-600" />
                    Required Measurement Hardware:
                  </div>
                  <div className="text-[11px] text-blue-800 dark:text-blue-300">
                    {item.sensorRequirement}
                  </div>
                </div>
              )}

              {/* Actionable Tips */}
              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Practical Household Protocol:
                </span>
                <ul className="space-y-1">
                  {item.tips.map((tip, tIdx) => (
                    <li key={tIdx} className="text-xs text-zinc-600 dark:text-zinc-300 flex items-start gap-2">
                      <span className="text-emerald-600 font-bold shrink-0">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-[11px] text-zinc-400">
                Pollution Abatement Efficacy: <strong className="text-zinc-700 dark:text-zinc-300">{item.efficacy}</strong>
              </span>
              <button
                type="button"
                onClick={() => onAskAIWithPrompt(`How should I apply the protocol "${item.title}" in my home?`)}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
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

