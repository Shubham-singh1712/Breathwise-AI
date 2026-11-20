'use client';

import React, { useState } from 'react';
import { AirQualityData, DailyActionItem } from '@/lib/types';
import { STANDARD_DAILY_ACTIONS } from '@/lib/mock-data';
import { 
  CalendarCheck2, 
  Bike, 
  Activity, 
  Home, 
  Filter, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Sparkles, 
  Leaf, 
  Shield 
} from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';

interface ActionPlanSectionProps {
  airQuality: AirQualityData;
  onAskAIWithPrompt: (question: string) => void;
}

export function ActionPlanSection({ airQuality, onAskAIWithPrompt }: ActionPlanSectionProps) {
  const { profile } = useProfile();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'commute' | 'routine' | 'outdoor' | 'household'>('all');

  const filteredActions = STANDARD_DAILY_ACTIONS.filter((action) => {
    if (selectedCategory !== 'all' && action.category !== selectedCategory) {
      return false;
    }
    // Filter based on severity applicability
    return action.applicableSeverity.includes(airQuality.severity);
  });

  const getActionBadge = (actionType: DailyActionItem['actionType']) => {
    switch (actionType) {
      case 'recommended':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> High-Impact Recommended
          </span>
        );
      case 'caution':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <AlertTriangle className="w-3.5 h-3.5" /> Cautionary Adaptation
          </span>
        );
      case 'avoid':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5" /> High Risk — Avoid Today
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
              <CalendarCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                Daily Smog Abatement & Action Plan
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                Tailored low-emission routines and exposure harm-reduction for AQI {airQuality.aqi} ({airQuality.severity}).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAskAIWithPrompt(`Given today's AQI of ${airQuality.aqi} in ${airQuality.locationName}, give me a detailed morning-to-night hour-by-hour schedule.`)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate AI Daily Schedule</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-zinc-400 font-medium shrink-0 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter Category:
          </span>
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              selectedCategory === 'all'
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            All Routines ({filteredActions.length})
          </button>
          <button
            onClick={() => setSelectedCategory('commute')}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              selectedCategory === 'commute'
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            Commute & Mobility
          </button>
          <button
            onClick={() => setSelectedCategory('outdoor')}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              selectedCategory === 'outdoor'
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            Outdoor Physical Activity
          </button>
          <button
            onClick={() => setSelectedCategory('routine')}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              selectedCategory === 'routine'
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            Daily Protection Routine
          </button>
          <button
            onClick={() => setSelectedCategory('household')}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              selectedCategory === 'household'
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            Household & Neighborhood
          </button>
        </div>
      </div>

      {/* Action Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredActions.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm flex flex-col justify-between transition-all hover:border-emerald-500/40"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                {getActionBadge(item.actionType)}
                {item.expectedEmissionReductionKgCo2e && (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <Leaf className="w-3 h-3" />
                    -{item.expectedEmissionReductionKgCo2e} kg CO2e
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Exposure Reduction Estimate */}
              {item.exposureReductionPercent && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800 text-xs">
                  <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-zinc-700 dark:text-zinc-300">
                    Estimated particulate exposure reduction: <strong>~{item.exposureReductionPercent}%</strong>
                  </span>
                </div>
              )}

              {/* Benefits Breakdown */}
              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Key Benefits:
                </span>
                <ul className="space-y-1">
                  {item.benefits.map((b, bIdx) => (
                    <li key={bIdx} className="text-xs text-zinc-600 dark:text-zinc-300 flex items-start gap-2">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Explicit Limitations Breakdown */}
              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Limitations & Real-World Constraints:
                </span>
                <ul className="space-y-1">
                  {item.limitations.map((l, lIdx) => (
                    <li key={lIdx} className="text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-2">
                      <span className="text-amber-600 font-bold shrink-0">⚠</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-[11px] text-zinc-400">
                Category: <strong className="capitalize text-zinc-600 dark:text-zinc-300">{item.category}</strong>
              </span>
              <button
                type="button"
                onClick={() => onAskAIWithPrompt(`Can you explain the specifics of implementing "${item.title}" for my lifestyle?`)}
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

