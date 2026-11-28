'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  COMMUTE_SIMULATOR_MODES,
  CommuteModeId,
  CommuteSimulationResult,
  simulateCommuteImpact,
  CommuteLogCategory,
} from '@/lib/services/impactService';
import { ArrowRight, Calculator, CheckCircle2, Fuel, Info, Leaf, Wallet } from 'lucide-react';

export interface CommuteSimulatorInsight {
  currentModeLabel: string;
  alternativeModeLabel: string;
  period: 'monthly' | 'annual';
  emissionsSavedKg: number | null;
  costSavedInr: number;
  totalDistanceKm: number;
}

interface CommuteSimulatorProps {
  onLogSimulatedAction?: (payload: {
    actionType: CommuteLogCategory;
    description: string;
    quantityValue: number;
    quantityUnit: 'km';
  }) => Promise<void> | void;
  onSimulationChange?: (insight: CommuteSimulatorInsight | null) => void;
}

const MODE_OPTIONS = Object.values(COMMUTE_SIMULATOR_MODES);
const SIMULATOR_STORAGE_KEY = 'breathewise_commute_sim_v1';

interface StoredSimulatorState {
  oneWayDistanceKm: number;
  travelDaysPerMonth: number;
  currentMode: CommuteModeId;
  alternativeMode: CommuteModeId;
  period: 'monthly' | 'annual';
  currentEfficiency: number;
  currentUnitPrice: number;
  altUnitPrice: number;
}

export function CommuteSimulator({
  onLogSimulatedAction,
  onSimulationChange,
}: CommuteSimulatorProps) {
  const [oneWayDistanceKm, setOneWayDistanceKm] = useState<number>(12);
  const [travelDaysPerMonth, setTravelDaysPerMonth] = useState<number>(22);
  const [currentMode, setCurrentMode] = useState<CommuteModeId>('petrol_car');
  const [alternativeMode, setAlternativeMode] = useState<CommuteModeId>('metro_train');
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');

  const currentSpec = COMMUTE_SIMULATOR_MODES[currentMode];
  const altSpec = COMMUTE_SIMULATOR_MODES[alternativeMode];

  const [currentEfficiency, setCurrentEfficiency] = useState<number>(
    currentSpec.defaultEfficiencyKmPerUnit
  );
  const [currentUnitPrice, setCurrentUnitPrice] = useState<number>(
    currentSpec.defaultUnitPriceInr
  );
  const [altUnitPrice, setAltUnitPrice] = useState<number>(altSpec.defaultUnitPriceInr);
  const [hydrated, setHydrated] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [loggedFeedback, setLoggedFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SIMULATOR_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSimulatorState>;
        if (typeof parsed.oneWayDistanceKm === 'number') setOneWayDistanceKm(parsed.oneWayDistanceKm);
        if (typeof parsed.travelDaysPerMonth === 'number') setTravelDaysPerMonth(parsed.travelDaysPerMonth);
        if (parsed.currentMode && parsed.currentMode in COMMUTE_SIMULATOR_MODES) {
          setCurrentMode(parsed.currentMode);
        }
        if (parsed.alternativeMode && parsed.alternativeMode in COMMUTE_SIMULATOR_MODES) {
          setAlternativeMode(parsed.alternativeMode);
        }
        if (parsed.period === 'monthly' || parsed.period === 'annual') setPeriod(parsed.period);
        if (typeof parsed.currentEfficiency === 'number') setCurrentEfficiency(parsed.currentEfficiency);
        if (typeof parsed.currentUnitPrice === 'number') setCurrentUnitPrice(parsed.currentUnitPrice);
        if (typeof parsed.altUnitPrice === 'number') setAltUnitPrice(parsed.altUnitPrice);
      }
    } catch {
      // ignore invalid stored state
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const state: StoredSimulatorState = {
        oneWayDistanceKm,
        travelDaysPerMonth,
        currentMode,
        alternativeMode,
        period,
        currentEfficiency,
        currentUnitPrice,
        altUnitPrice,
      };
      localStorage.setItem(SIMULATOR_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [
    hydrated,
    oneWayDistanceKm,
    travelDaysPerMonth,
    currentMode,
    alternativeMode,
    period,
    currentEfficiency,
    currentUnitPrice,
    altUnitPrice,
  ]);

  const handleCurrentModeChange = (mode: CommuteModeId) => {
    setCurrentMode(mode);
    const spec = COMMUTE_SIMULATOR_MODES[mode];
    setCurrentEfficiency(spec.defaultEfficiencyKmPerUnit);
    setCurrentUnitPrice(spec.defaultUnitPriceInr);
  };

  const handleAltModeChange = (mode: CommuteModeId) => {
    setAlternativeMode(mode);
    const spec = COMMUTE_SIMULATOR_MODES[mode];
    setAltUnitPrice(spec.defaultUnitPriceInr);
  };

  const result: CommuteSimulationResult = useMemo(
    () =>
      simulateCommuteImpact({
        oneWayDistanceKm,
        travelDaysPerMonth,
        currentMode,
        alternativeMode,
        currentEfficiencyKmPerUnit: currentEfficiency,
        currentUnitPriceInr: currentUnitPrice,
        alternativeUnitPriceInr: altUnitPrice,
        period,
      }),
    [
      oneWayDistanceKm,
      travelDaysPerMonth,
      currentMode,
      alternativeMode,
      currentEfficiency,
      currentUnitPrice,
      altUnitPrice,
      period,
    ]
  );

  useEffect(() => {
    if (!onSimulationChange) return;
    if (!result.valid) {
      onSimulationChange(null);
      return;
    }
    onSimulationChange({
      currentModeLabel: result.currentModeSpec.label,
      alternativeModeLabel: result.alternativeModeSpec.label,
      period: result.period,
      emissionsSavedKg: result.emissionsSavedKg,
      costSavedInr: result.costSavedInr,
      totalDistanceKm: result.totalPeriodDistanceKm,
    });
  }, [result, onSimulationChange]);

  const maxEmissionsKg = Math.max(
    result.currentEmissionsKg ?? 0,
    result.alternativeEmissionsKg ?? 0,
    0.01
  );

  const handleLogShift = async () => {
    if (!onLogSimulatedAction || !result.valid) return;
    setIsLogging(true);
    setLoggedFeedback(null);
    try {
      await onLogSimulatedAction({
        actionType: result.alternativeModeSpec.logActionType,
        description: `Simulated commute shift: ${result.currentModeSpec.shortLabel} to ${result.alternativeModeSpec.shortLabel} (${result.roundTripKmPerDay} km/day)`,
        quantityValue: result.roundTripKmPerDay,
        quantityUnit: 'km',
      });
      setLoggedFeedback(`Logged ${result.roundTripKmPerDay} km day-shift to your impact ledger.`);
    } finally {
      setIsLogging(false);
    }
  };

  return (
    <section
      aria-label="Commute Carbon Footprint and Financial Savings Simulator"
      className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/90 p-6 sm:p-8 shadow-2xl space-y-6 text-[#F0EFE6]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F0EFE6]/10 pb-5">
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-2xl bg-[#10231D] border border-[#477B60]/40 text-[#78A8CE]">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#9BAF9C]">
              Commute Carbon & Cost Simulator
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#F0EFE6]">
              Compare Commute Emissions & Monthly Savings
            </h2>
            <p className="text-xs text-[#9BAF9C] mt-1">
              Estimate personal CO2e and fuel/fare savings from switching your daily commute mode.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[#F0EFE6]/10 bg-[#080D12] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              period === 'monthly'
                ? 'bg-[#477B60] text-white'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setPeriod('annual')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              period === 'annual'
                ? 'bg-[#477B60] text-white'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
            }`}
          >
            Annual (12 mo)
          </button>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/70 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="sim-distance" className="font-semibold text-[#9BAF9C]">
              One-way distance (km)
            </label>
            <span className="font-mono font-bold text-[#F0EFE6]">{oneWayDistanceKm} km</span>
          </div>
          <input
            id="sim-distance"
            type="range"
            min={0}
            max={60}
            step={0.5}
            aria-valuetext={`${oneWayDistanceKm} kilometers`}
            value={oneWayDistanceKm}
            onChange={(e) => setOneWayDistanceKm(Number(e.target.value))}
            className="w-full h-6 accent-[#477B60]"
          />
          <input
            type="number"
            min={0}
            max={250}
            step={0.5}
            aria-label="One-way distance in kilometers"
            value={oneWayDistanceKm}
            onChange={(e) => setOneWayDistanceKm(Math.max(0, Number(e.target.value)))}
            className="w-full min-h-[36px] rounded-xl border border-[#F0EFE6]/10 bg-[#0B1420] px-3 py-1.5 text-xs font-mono text-[#F0EFE6]"
          />
        </div>

        <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/70 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="sim-days" className="font-semibold text-[#9BAF9C]">
              Travel days / month
            </label>
            <span className="font-mono font-bold text-[#F0EFE6]">{travelDaysPerMonth} days</span>
          </div>
          <input
            id="sim-days"
            type="range"
            min={0}
            max={31}
            step={1}
            aria-valuetext={`${travelDaysPerMonth} days per month`}
            value={travelDaysPerMonth}
            onChange={(e) => setTravelDaysPerMonth(Number(e.target.value))}
            className="w-full h-6 accent-[#477B60]"
          />
          <input
            type="number"
            min={0}
            max={31}
            step={1}
            aria-label="Travel days per month"
            value={travelDaysPerMonth}
            onChange={(e) =>
              setTravelDaysPerMonth(Math.min(31, Math.max(0, Math.round(Number(e.target.value)))))
            }
            className="w-full min-h-[36px] rounded-xl border border-[#F0EFE6]/10 bg-[#0B1420] px-3 py-1.5 text-xs font-mono text-[#F0EFE6]"
          />
        </div>

        <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/70 p-4 space-y-3">
          <div>
            <label htmlFor="sim-current-mode" className="block text-xs font-semibold text-[#9BAF9C] mb-1">
              Current commute mode
            </label>
            <select
              id="sim-current-mode"
              value={currentMode}
              onChange={(e) => handleCurrentModeChange(e.target.value as CommuteModeId)}
              className="w-full rounded-xl border border-[#F0EFE6]/15 bg-[#0B1420] px-3 py-2 text-xs text-[#F0EFE6]"
            >
              {MODE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sim-alt-mode" className="block text-xs font-semibold text-[#9BAF9C] mb-1">
              Alternative commute mode
            </label>
            <select
              id="sim-alt-mode"
              value={alternativeMode}
              onChange={(e) => handleAltModeChange(e.target.value as CommuteModeId)}
              className="w-full rounded-xl border border-[#477B60]/40 bg-[#10231D] px-3 py-2 text-xs text-[#F0EFE6]"
            >
              {MODE_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Editable Efficiency & Cost Assumptions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {currentSpec.pricingModel === 'fuel_efficiency' && (
          <div className="rounded-xl border border-[#F0EFE6]/10 bg-[#080D12]/60 p-3">
            <label htmlFor="sim-current-efficiency" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9BAF9C] mb-1">
              <Fuel className="w-3.5 h-3.5 text-[#D9B675]" aria-hidden="true" />
              Current efficiency (km/{currentSpec.costUnitLabel})
            </label>
            <input
              id="sim-current-efficiency"
              type="number"
              min={1}
              step={0.5}
              value={currentEfficiency}
              onChange={(e) => setCurrentEfficiency(Math.max(1, Number(e.target.value)))}
              className="w-full min-h-[36px] rounded-lg border border-[#F0EFE6]/10 bg-[#0B1420] px-2.5 py-1.5 text-xs font-mono text-[#F0EFE6]"
            />
          </div>
        )}

        {currentSpec.pricingModel !== 'zero_cost' && (
          <div className="rounded-xl border border-[#F0EFE6]/10 bg-[#080D12]/60 p-3">
            <label htmlFor="sim-current-price" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9BAF9C] mb-1">
              <Wallet className="w-3.5 h-3.5 text-[#D9B675]" aria-hidden="true" />
              Current price (INR / {currentSpec.costUnitLabel})
            </label>
            <input
              id="sim-current-price"
              type="number"
              min={0}
              step={0.5}
              value={currentUnitPrice}
              onChange={(e) => setCurrentUnitPrice(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[36px] rounded-lg border border-[#F0EFE6]/10 bg-[#0B1420] px-2.5 py-1.5 text-xs font-mono text-[#F0EFE6]"
            />
          </div>
        )}

        {altSpec.pricingModel !== 'zero_cost' && (
          <div className="rounded-xl border border-[#F0EFE6]/10 bg-[#080D12]/60 p-3">
            <label htmlFor="sim-alt-price" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9BAF9C] mb-1">
              <Wallet className="w-3.5 h-3.5 text-[#78A8CE]" aria-hidden="true" />
              Alternative price (INR / {altSpec.costUnitLabel})
            </label>
            <input
              id="sim-alt-price"
              type="number"
              min={0}
              step={0.5}
              value={altUnitPrice}
              onChange={(e) => setAltUnitPrice(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[36px] rounded-lg border border-[#F0EFE6]/10 bg-[#0B1420] px-2.5 py-1.5 text-xs font-mono text-[#F0EFE6]"
            />
          </div>
        )}
      </div>

      {/* Results & Bar Chart */}
      {!result.valid ? (
        <div role="alert" className="rounded-2xl border border-[#D9B675]/30 bg-[#D9B675]/10 p-4 text-xs text-[#D9B675]">
          {result.unavailableReason}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* KPI Outputs */}
          <div aria-live="polite" className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#477B60]/40 bg-[#10231D]/70 p-4 space-y-1">
              <span className="text-[11px] font-mono uppercase text-[#9BAF9C]">
                Est. CO2e Avoided ({period})
              </span>
              <div className="text-2xl font-bold font-mono text-[#F0EFE6]">
                {result.emissionsSavedKg !== null ? `${result.emissionsSavedKg} kg` : 'N/A'}
              </div>
              <div className="text-[11px] text-[#78A8CE]">
                {result.emissionsReductionPct !== null
                  ? `${result.emissionsReductionPct}% reduction vs current`
                  : 'Factor unavailable'}
              </div>
            </div>

            <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/80 p-4 space-y-1">
              <span className="text-[11px] font-mono uppercase text-[#9BAF9C]">
                Est. Financial Savings
              </span>
              <div className="text-2xl font-bold font-mono text-[#D9B675]">
                ₹{Math.round(result.costSavedInr).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#9BAF9C]">
                ₹{Math.round(result.currentCostInr)} → ₹{Math.round(result.alternativeCostInr)}
              </div>
            </div>

            <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/80 p-4 space-y-1">
              <span className="text-[11px] font-mono uppercase text-[#9BAF9C]">
                Period Distance
              </span>
              <div className="text-2xl font-bold font-mono text-[#F0EFE6]">
                {result.totalPeriodDistanceKm} km
              </div>
              <div className="text-[11px] text-[#9BAF9C]">
                {result.roundTripKmPerDay} km/day round trip
              </div>
            </div>
          </div>

          {/* Emissions Comparison Chart */}
          <div className="lg:col-span-5 rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/80 p-4 flex flex-col justify-between space-y-3">
            <div className="text-xs font-semibold text-[#9BAF9C] uppercase font-mono">
              Emissions Comparison ({period})
            </div>

            <table className="sr-only">
              <caption>Commute emissions and cost comparison</caption>
              <thead>
                <tr>
                  <th scope="col">Mode</th>
                  <th scope="col">Emissions (kg CO2e)</th>
                  <th scope="col">Cost (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{result.currentModeSpec.label}</td>
                  <td>{result.currentEmissionsKg ?? 'Unavailable'}</td>
                  <td>{result.currentCostInr}</td>
                </tr>
                <tr>
                  <td>{result.alternativeModeSpec.label}</td>
                  <td>{result.alternativeEmissionsKg ?? 'Unavailable'}</td>
                  <td>{result.alternativeCostInr}</td>
                </tr>
              </tbody>
            </table>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>{result.currentModeSpec.shortLabel}</span>
                  <span className="font-mono font-semibold">{result.currentEmissionsKg} kg CO2e</span>
                </div>
                <div className="h-3 rounded-full bg-[#0B1420] overflow-hidden border border-[#F0EFE6]/10">
                  <div
                    className="h-full rounded-full bg-[#D9B675] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((result.currentEmissionsKg ?? 0) / maxEmissionsKg) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>{result.alternativeModeSpec.shortLabel}</span>
                  <span className="font-mono font-semibold text-[#477B60]">
                    {result.alternativeEmissionsKg} kg CO2e
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#0B1420] overflow-hidden border border-[#F0EFE6]/10">
                  <div
                    className="h-full rounded-full bg-[#477B60] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((result.alternativeEmissionsKg ?? 0) / maxEmissionsKg) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {onLogSimulatedAction && (
              <button
                type="button"
                disabled={isLogging}
                onClick={handleLogShift}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477B60] hover:bg-[#3d6b53] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition"
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>{isLogging ? 'Logging shift...' : 'Log 1 Day Shift to Impact Ledger'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {loggedFeedback && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#78A8CE]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{loggedFeedback}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Boundary & Methodology Footer */}
      <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/60 p-4 text-[11px] text-[#9BAF9C] space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-[#F0EFE6]">
          <Info className="w-3.5 h-3.5 text-[#78A8CE]" />
          <span>Boundary & Factor Transparency</span>
        </div>
        <p>{result.methodologyNote}</p>
        <p>
          Current ({result.currentModeSpec.shortLabel}): {result.currentModeSpec.boundaryNote} ({result.currentModeSpec.factorSource}).{' '}
          Alternative ({result.alternativeModeSpec.shortLabel}): {result.alternativeModeSpec.boundaryNote} ({result.alternativeModeSpec.factorSource}).
        </p>
      </div>
    </section>
  );
}
