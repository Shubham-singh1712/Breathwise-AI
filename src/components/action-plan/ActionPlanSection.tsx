'use client';

import React, { useState, useEffect } from 'react';
import { AirQualityData, DailyActionItem, UserActionRecord } from '@/lib/types';
import { STANDARD_DAILY_ACTIONS } from '@/lib/mock-data';
import { 
  CalendarCheck2, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Sparkles, 
  Sun,
  Sunrise,
  Sunset,
  Clock,
  RotateCcw,
  Filter
} from 'lucide-react';
import { useProfile } from '../profile/ProfileContext';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

interface ActionPlanSectionProps {
  airQuality: AirQualityData;
  stationContext?: CpcbStationObservation | null;
  onAskAIWithPrompt: (question: string) => void;
}

const ACTION_COMPLETION_STORAGE_KEY = 'airindx_action_completion_v1';

export function ActionPlanSection({ airQuality, stationContext, onAskAIWithPrompt }: ActionPlanSectionProps) {
  const { profile, user } = useProfile();
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<'all' | 'morning' | 'daytime' | 'evening'>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'commute' | 'routine' | 'outdoor' | 'household'>('all');
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  // Load saved completions from localStorage
  useEffect(() => {
    if (user) {
      void fetch('/api/actions')
        .then((response) => response.ok ? response.json() : null)
        .then((data) => {
          if (Array.isArray(data?.actions)) {
            const actions = data.actions as UserActionRecord[];
            setCompletedIds(new Set(
              actions
                .filter((action) => action.actionType === 'routine')
                .map((action) => action.category)
            ));
          }
        })
        .catch(() => {
          setActionError('Unable to load saved routine progress.');
        });
      return;
    }
    try {
      const raw = localStorage.getItem(ACTION_COMPLETION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCompletedIds(new Set(parsed));
        }
      }
    } catch {
      // ignore
    }
  }, [user]);

  const toggleComplete = async (id: string) => {
    setActionError(null);
    const wasCompleted = completedIds.has(id);
    const prevSnapshot = new Set(completedIds);
    const next = new Set(completedIds);
    if (wasCompleted) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setCompletedIds(next);

    if (user) {
      try {
        const res = wasCompleted
          ? await fetch(`/api/actions?id=${encodeURIComponent(`routine-${id}`)}`, { method: 'DELETE' })
          : await fetch('/api/actions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: `routine-${id}`, actionType: 'routine', category: id, details: { title: id } }),
            });
        if (!res.ok) {
          setCompletedIds(prevSnapshot);
          setActionError('Unable to save routine progress. Please try again.');
          return;
        }
      } catch {
        setCompletedIds(prevSnapshot);
        setActionError('Network error while saving routine progress.');
        return;
      }
    }
    try {
      localStorage.setItem(ACTION_COMPLETION_STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {
      // ignore
    }
  };

  const handleResetProgress = async () => {
    setActionError(null);
    if (user) {
      try {
        const res = await fetch('/api/actions?actionType=routine', { method: 'DELETE' });
        if (!res.ok) {
          setActionError('Unable to reset saved routine progress.');
          return;
        }
      } catch {
        setActionError('Network error while resetting routine progress.');
        return;
      }
    }
    setCompletedIds(new Set());
    try {
      localStorage.removeItem(ACTION_COMPLETION_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const actionsWithTime = STANDARD_DAILY_ACTIONS.map((action, idx) => {
    let timeSlot: 'morning' | 'daytime' | 'evening' = 'morning';
    let timeLabel = 'Morning (06:00 - 11:00)';
    let priority: 'high' | 'medium' | 'low' = 'high';

    if (action.category === 'commute') {
      timeSlot = 'morning';
      timeLabel = 'Morning Rush Hour (07:30 - 10:00)';
      priority = 'high';
    } else if (action.category === 'outdoor') {
      timeSlot = 'daytime';
      timeLabel = 'Midday Solar Window (12:00 - 15:30)';
      priority = 'medium';
    } else if (action.category === 'household') {
      timeSlot = 'evening';
      timeLabel = 'Evening & Night (18:00 - 22:30)';
      priority = 'high';
    } else {
      timeSlot = idx % 2 === 0 ? 'morning' : 'daytime';
      timeLabel = timeSlot === 'morning' ? 'Morning Routine' : 'Afternoon Protocol';
      priority = 'medium';
    }

    return {
      ...action,
      timeSlot,
      timeLabel,
      priority,
    };
  });

  const hasVulnerable =
    profile.householdContext.hasRespiratoryCondition ||
    profile.householdContext.hasInfantsOrChildren ||
    profile.householdContext.hasElderlyMembers;

  const filteredActions = actionsWithTime
    .filter((action) => {
      if (selectedCategory !== 'all' && action.category !== selectedCategory) {
        return false;
      }
      if (selectedTimeSlot !== 'all' && action.timeSlot !== selectedTimeSlot) {
        return false;
      }
      return action.applicableSeverity.includes(airQuality.severity);
    })
    .sort((a, b) => {
      const score = (item: typeof a) => {
        let s = 0;
        if (hasVulnerable && (item.category === 'household' || item.category === 'routine')) s += 3;
        if (profile.commuteMethod === 'car_solo' && item.category === 'commute') s += 2;
        if (profile.personalPreferences.hasHomeAirPurifier && item.category === 'household') s += 1;
        return s;
      };
      return score(b) - score(a);
    });

  const completedCount = filteredActions.filter((a) => completedIds.has(a.id)).length;
  const progressPercent = filteredActions.length > 0 ? Math.round((completedCount / filteredActions.length) * 100) : 0;

  const getActionBadge = (actionType: DailyActionItem['actionType']) => {
    switch (actionType) {
      case 'recommended':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Recommended
          </span>
        );
      case 'caution':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950 text-amber-300 border border-amber-800">
            <AlertTriangle className="w-3.5 h-3.5" /> Cautionary
          </span>
        );
      case 'avoid':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950 text-rose-300 border border-rose-800">
            <XCircle className="w-3.5 h-3.5" /> High Risk — Avoid
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 text-white max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <CalendarCheck2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
                Daily Smog Abatement Protocol
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-sans text-white">
                Daily Action & Protection Plan
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Structured morning, daytime, and evening routines tailored for{' '}
                {stationContext ? `${stationContext.city} (${stationContext.stationName})` : airQuality.locationName}{' '}
                (AQI {stationContext?.aqiValue ?? airQuality.aqi}, {stationContext?.aqiCategory ?? airQuality.severity})
                {hasVulnerable ? ' · Prioritized for sensitive household members' : ''}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetProgress}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition"
              title="Reset completed checkboxes"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>

            <button
              onClick={() => onAskAIWithPrompt(`Given today's AQI of ${airQuality.aqi} in ${airQuality.locationName}, give me a detailed morning-to-night hour-by-hour schedule.`)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-2xl bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-500/30"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate AI Schedule</span>
            </button>
          </div>
        </div>

        {/* Progress Visualization Bar */}
        <div className="mt-6 p-4 rounded-2xl bg-[#121c40] border border-blue-500/20 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">
              Today&apos;s Protocol Completion: <strong>{completedCount} of {filteredActions.length} Actions Completed</strong>
            </span>
            <span className="font-mono font-bold text-blue-400">
              {progressPercent}% Done
            </span>
          </div>

          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
            <div
              className="h-full bg-blue-500 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {actionError && (
            <p role="alert" className="text-xs text-rose-300 pt-1">
              {actionError}
            </p>
          )}
        </div>

        {/* Time-of-Day Filter Tabs */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium mr-1 flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-blue-400" /> Time Window:
            </span>
            <button
              onClick={() => setSelectedTimeSlot('all')}
              className={`px-3 py-1.5 rounded-xl font-medium transition ${
                selectedTimeSlot === 'all'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-[#121c40] text-slate-300 hover:text-white'
              }`}
            >
              Full Day ({actionsWithTime.length})
            </button>
            <button
              onClick={() => setSelectedTimeSlot('morning')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                selectedTimeSlot === 'morning'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-[#121c40] text-slate-300 hover:text-white'
              }`}
            >
              <Sunrise className="w-3.5 h-3.5" /> Morning
            </button>
            <button
              onClick={() => setSelectedTimeSlot('daytime')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                selectedTimeSlot === 'daytime'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-[#121c40] text-slate-300 hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Daytime
            </button>
            <button
              onClick={() => setSelectedTimeSlot('evening')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                selectedTimeSlot === 'evening'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-[#121c40] text-slate-300 hover:text-white'
              }`}
            >
              <Sunset className="w-3.5 h-3.5" /> Evening
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-slate-400 font-medium mr-1 flex items-center gap-1 font-mono">
              <Filter className="w-3.5 h-3.5 text-blue-400" /> Category:
            </span>
            {(['all', 'commute', 'outdoor', 'household'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white font-bold'
                    : 'bg-[#121c40] text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredActions.map((item) => {
          const isDone = completedIds.has(item.id);
          return (
            <div
              key={item.id}
              className={`rounded-3xl border p-6 transition-all shadow-2xl flex flex-col justify-between ${
                isDone
                  ? 'bg-[#121c40]/90 border-blue-500/50'
                  : 'bg-[#0e1633]/85 border-white/10 hover:border-blue-500/30'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                    {item.timeLabel}
                  </span>
                  {getActionBadge(item.actionType)}
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggleComplete(item.id)}
                    className="mt-1 w-5 h-5 rounded-md bg-[#121c40] border-white/20 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <div>
                    <h3 className={`text-base font-bold text-white font-sans ${isDone ? 'line-through text-slate-400' : ''}`}>
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Direct Benefits:
                  </span>
                  <ul className="space-y-1">
                    {item.benefits.map((b, bIdx) => (
                      <li key={bIdx} className="text-xs text-slate-300 flex items-start gap-2">
                        <span className="text-blue-400 font-bold shrink-0">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Category: <strong className="text-white capitalize">{item.category}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onAskAIWithPrompt(`How do I best execute "${item.title}" given today's AQI in ${airQuality.locationName}?`)}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  <span>Ask AI Guidance</span>
                  <Sparkles className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
