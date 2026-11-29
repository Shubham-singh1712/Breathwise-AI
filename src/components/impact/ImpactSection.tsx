'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UserActionRecord, ImpactCalculation } from '@/lib/types';
import { calculateActionImpact, DetailedImpactBreakdown, CommuteLogCategory } from '@/lib/services/impactService';
import { CommuteSimulator, CommuteSimulatorInsight } from './CommuteSimulator';
import { useProfile } from '../profile/ProfileContext';
import { 
  Leaf, 
  PlusCircle, 
  ChevronDown, 
  ChevronUp, 
  Info, 
  CheckCircle2, 
  AlertCircle, 
  TrendingUp, 
  Calendar, 
  ExternalLink,
  Shield,
  Trash2,
  Bike,
  Sparkles
} from 'lucide-react';

const ACTIONS_STORAGE_KEY = 'airindx_user_actions_v1';

interface ImpactSectionProps {
  onAskAIWithPrompt?: (prompt: string) => void;
  onSimulationChange?: (insight: CommuteSimulatorInsight | null) => void;
}

export function ImpactSection({ onAskAIWithPrompt, onSimulationChange }: ImpactSectionProps) {
  const { user } = useProfile();
  const [actions, setActions] = useState<UserActionRecord[]>([]);
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const [showLogModal, setShowLogModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const logTriggerRef = useRef<HTMLButtonElement>(null);
  const logDialogRef = useRef<HTMLDivElement>(null);
  const wasLogModalOpenRef = useRef(false);

  useEffect(() => {
    if (!showLogModal) {
      if (wasLogModalOpenRef.current) {
        logTriggerRef.current?.focus();
      }
      wasLogModalOpenRef.current = false;
      return;
    }
    wasLogModalOpenRef.current = true;
    logDialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowLogModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLogModal]);

  // Form State
  const [actionType, setActionType] = useState<'commute' | 'indoor' | 'routine' | 'community'>('commute');
  const [chosenMode, setChosenMode] = useState<string>('metro_train');
  const [baselineMode, setBaselineMode] = useState<string>('car_solo');
  const [distanceKm, setDistanceKm] = useState<number>(10);
  const [notes, setNotes] = useState<string>('');
  const [customCategory, setCustomCategory] = useState<string>('air_purifier_eco_mode');

  useEffect(() => {
    if (user) {
      void fetch('/api/actions')
        .then((response) => response.ok ? response.json() : null)
        .then((data) => {
          if (data?.actions) setActions(data.actions);
        })
        .catch(() => {
          setActionError('Unable to load saved environmental action records.');
        });
      return;
    }
    try {
      const raw = localStorage.getItem(ACTIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setActions(parsed);
          return;
        }
      }
      setActions([]);
    } catch {
      setActions([]);
    }
  }, [user]);

  const saveActions = (newActions: UserActionRecord[]) => {
    setActions(newActions);
    try {
      localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(newActions));
    } catch {
      // ignore
    }
  };

  const handleAddAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    const newRecord: UserActionRecord = {
      id: `act-${Date.now()}`,
      userId: 'current-user',
      actionType,
      category: actionType === 'commute' ? chosenMode : customCategory,
      timestamp: new Date().toISOString(),
      details: {
        baselineMode: actionType === 'commute' ? baselineMode : undefined,
        chosenMode: actionType === 'commute' ? chosenMode : undefined,
        distanceKm: actionType === 'commute' ? Number(distanceKm) : undefined,
        notes: notes.trim(),
      },
    };

    const next = [newRecord, ...actions];
    if (user) {
      try {
        const response = await fetch('/api/actions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newRecord),
        });
        if (!response.ok) {
          const errData = await response.json().catch(() => null);
          setActionError(errData?.error || 'Could not save action record.');
          return;
        }
        saveActions(next);
      } catch {
        setActionError('Network error while saving action record.');
        return;
      }
    } else {
      saveActions(next);
    }
    setShowLogModal(false);
    setNotes('');
  };

  const handleDeleteAction = async (id: string) => {
    setActionError(null);
    if (user) {
      try {
        const response = await fetch(`/api/actions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (!response.ok) {
          setActionError('Could not delete action record.');
          return;
        }
      } catch {
        setActionError('Network error while deleting action record.');
        return;
      }
    }
    const next = actions.filter((a) => a.id !== id);
    saveActions(next);
  };

  const handleLogSimulatedAction = async (payload: {
    actionType: CommuteLogCategory;
    description: string;
    quantityValue: number;
    quantityUnit: 'km';
  }) => {
    setActionError(null);
    const newRecord: UserActionRecord = {
      id: `act-${Date.now()}`,
      userId: 'current-user',
      actionType: 'commute',
      category: payload.actionType,
      timestamp: new Date().toISOString(),
      details: {
        baselineMode: 'car_solo',
        chosenMode: payload.actionType,
        distanceKm: payload.quantityValue,
        notes: payload.description,
      },
    };

    const next = [newRecord, ...actions];
    if (user) {
      try {
        const response = await fetch('/api/actions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newRecord),
        });
        if (!response.ok) {
          const errData = await response.json().catch(() => null);
          setActionError(errData?.error || 'Could not log simulated commute.');
          return;
        }
        saveActions(next);
      } catch {
        setActionError('Network error while logging simulated commute.');
      }
    } else {
      saveActions(next);
    }
  };

  let totalAvoidedGrams = 0;
  let quantifiableActionCount = 0;

  actions.forEach((a) => {
    const { calculation } = calculateActionImpact(a);
    if (calculation.estimatedEmissionAvoidedGrams) {
      totalAvoidedGrams += calculation.estimatedEmissionAvoidedGrams;
      quantifiableActionCount += 1;
    }
  });

  const totalAvoidedKg = Math.round((totalAvoidedGrams / 1000) * 100) / 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 text-white max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
                Verified Accountability Ledger
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-sans text-white">
                My Environmental Impact & Avoided Emissions
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Transparent accountability of actions you have explicitly completed. Zero unscientific claims.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={logTriggerRef}
              type="button"
              onClick={() => setShowLogModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-500/30"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Record Sustainable Action</span>
            </button>
          </div>
        </div>

        {/* Impact Transparency Banner */}
        <div className="mt-5 p-4 rounded-2xl bg-[#121c40]/80 border border-blue-500/20 text-xs text-slate-300 space-y-1">
          <div className="font-semibold text-blue-300 flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            <span>Scientific Impact Methodology Guarantee</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            All numerical values below represent <strong>estimated avoided greenhouse gas emissions</strong> calculated deterministically using UK DEFRA 2024 and US EPA reference conversion factors. We never claim personal actions directly alter ambient city-wide AQI readings.
          </p>
        </div>
        {actionError && (
          <div role="alert" className="mt-3 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
            {actionError}
          </div>
        )}
      </div>

      <CommuteSimulator
        onLogSimulatedAction={handleLogSimulatedAction}
        onSimulationChange={onSimulationChange}
      />

      {/* Impact KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0e1633]/85 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
            Avoided Emissions
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-blue-400 font-sans">
              {totalAvoidedKg}
            </span>
            <span className="text-xs font-bold font-mono text-slate-400">kg CO2e</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Across {quantifiableActionCount} quantified mobility choices
          </div>
        </div>

        <div className="bg-[#0e1633]/85 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
            Actions Completed
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-white font-sans">
              {actions.length}
            </span>
            <span className="text-xs font-bold text-slate-400">total records</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Including indoor & habit protocols
          </div>
        </div>

        <div className="bg-[#0e1633]/85 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
            Equivalent Impact
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-amber-400 font-sans">
              {Math.round(totalAvoidedKg * 4.2)}
            </span>
            <span className="text-xs font-bold text-slate-400">km car-equivalent</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Based on average passenger vehicle emissions
          </div>
        </div>
      </div>

      {/* Activity Ledger List */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-white font-sans">
          Recorded Activity Ledger
        </h2>

        {actions.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#0e1633]/60 border border-white/10 text-center text-xs text-slate-400 space-y-2">
            <div>No sustainable actions logged yet.</div>
            <button
              onClick={() => setShowLogModal(true)}
              className="text-blue-400 hover:text-blue-300 font-semibold"
            >
              Record your first action
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {actions.map((act) => {
              const { calculation, breakdown } = calculateActionImpact(act);
              const isExpanded = expandedActionId === act.id;

              return (
                <div
                  key={act.id}
                  className="rounded-2xl border border-white/10 bg-[#0e1633]/80 p-5 shadow-xl space-y-3 transition-all hover:border-blue-500/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#121c40] text-blue-400 border border-white/10">
                          {act.actionType}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {new Date(act.timestamp).toLocaleDateString()} {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white text-sm">
                        {breakdown.actionRecorded}
                      </h3>
                      {act.details.notes && (
                        <p className="text-xs text-slate-300">{act.details.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {calculation.estimatedEmissionAvoidedGrams ? (
                        <div className="text-right">
                          <div className="text-base font-bold text-blue-400 font-mono">
                            {(calculation.estimatedEmissionAvoidedGrams / 1000).toFixed(2)} kg
                          </div>
                          <div className="text-[10px] text-slate-400">CO2e avoided</div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Habit / Non-quantifiable</span>
                      )}

                      <button
                        onClick={() => setExpandedActionId(isExpanded ? null : act.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                        title="View calculation methodology"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      <button
                        onClick={() => handleDeleteAction(act.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Methodology Drawer */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-white/10 text-xs text-slate-300 space-y-2 animate-in fade-in">
                      <div className="p-3 rounded-xl bg-[#121c40] space-y-1">
                        <div className="font-semibold text-white">Calculation Breakdown:</div>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
                          {breakdown.calculationFormula}
                        </p>
                        <div className="text-[10px] text-slate-400 font-mono pt-1">
                          Source: {breakdown.referenceSource} | Nature: {breakdown.isMeasuredVsEstimated}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Log Modal */}
      {showLogModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-action-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            ref={logDialogRef}
            tabIndex={-1}
            className="w-full max-w-lg rounded-3xl bg-[#0b122c] border border-blue-500/30 p-6 shadow-2xl space-y-4 text-white animate-in zoom-in-95 outline-none"
          >
            <h3 id="log-action-title" className="font-bold text-base font-sans">Record Sustainable Action</h3>
            <form onSubmit={handleAddAction} className="space-y-4 text-xs">
              {actionError && (
                <div role="alert" className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                  {actionError}
                </div>
              )}
              <div>
                <label htmlFor="impact-action-category" className="block text-slate-300 mb-1 font-semibold">Action Category</label>
                <select
                  id="impact-action-category"
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as 'commute' | 'routine' | 'indoor' | 'community')}
                  className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white"
                >
                  <option value="commute">Commute / Travel Mode Shift</option>
                  <option value="routine">Routine / Remote Work Shift</option>
                  <option value="indoor">Indoor Purification Habit</option>
                  <option value="community">Community Clean Air Participation</option>
                </select>
              </div>

              {actionType === 'commute' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="impact-chosen-mode" className="block text-slate-300 mb-1">Chosen Mode</label>
                      <select
                        id="impact-chosen-mode"
                        value={chosenMode}
                        onChange={(e) => setChosenMode(e.target.value)}
                        className="w-full p-2 rounded-xl bg-[#121c40] border border-white/10 text-white"
                      >
                        <option value="metro_train">Electric Metro</option>
                        <option value="bicycle">Bicycle / E-Bike</option>
                        <option value="walk">Walking</option>
                        <option value="bus">Public Bus</option>
                        <option value="carpool">Carpool</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="impact-baseline-mode" className="block text-slate-300 mb-1">Replaced Baseline</label>
                      <select
                        id="impact-baseline-mode"
                        value={baselineMode}
                        onChange={(e) => setBaselineMode(e.target.value)}
                        className="w-full p-2 rounded-xl bg-[#121c40] border border-white/10 text-white"
                      >
                        <option value="car_solo">Personal Car Solo</option>
                        <option value="taxi">Solo Ride-Hail</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="impact-distance-km" className="block text-slate-300 mb-1">One-Way Distance (km)</label>
                    <input
                      id="impact-distance-km"
                      type="number"
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(Number(e.target.value))}
                      className="w-full p-2 rounded-xl bg-[#121c40] border border-white/10 text-white"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="impact-notes" className="block text-slate-300 mb-1">Notes</label>
                <textarea
                  id="impact-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Took metro during winter smog episode"
                  className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white h-20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold text-white shadow-md shadow-blue-500/30"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
