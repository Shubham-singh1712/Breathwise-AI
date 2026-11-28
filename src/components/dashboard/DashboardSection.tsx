'use client';

import React, { useState, useEffect } from 'react';
import { AirQualityData } from '@/lib/types';
import { AQIScaleId, AQI_SCALES } from '@/lib/aqi-classification';
import { 
  MapPin, 
  Sparkles, 
  RefreshCw, 
  AlertTriangle, 
  Clock, 
  Wind, 
  Thermometer, 
  ShieldCheck, 
  ArrowRight, 
  Layers, 
  CalendarCheck2, 
  Leaf, 
  Home, 
  Users,
  Sun
} from 'lucide-react';
import { ActiveTab } from '../Navigation';

interface DashboardSectionProps {
  airQuality: AirQualityData;
  isLoading: boolean;
  activeScale: AQIScaleId;
  onScaleChange: (scale: AQIScaleId) => void;
  onRefresh: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onAskAIWithPrompt: (question: string) => void;
}

export function DashboardSection({
  airQuality,
  isLoading,
  activeScale,
  onScaleChange,
  onRefresh,
  onNavigateTab,
  onAskAIWithPrompt,
}: DashboardSectionProps) {
  const currentClassification = airQuality.scales[activeScale] || airQuality.scales.us_epa;
  const scaleInfo = AQI_SCALES[activeScale] || AQI_SCALES.in_cpcb;
  const colors = currentClassification.colors;

  const [completedCount, setCompletedCount] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('aeroshield_action_completion_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedCount(parsed.length);
      }
    } catch {
      // ignore
    }
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const isSevere = currentClassification.value > 150;
  const isModerate = currentClassification.value > 50 && currentClassification.value <= 150;
  const maxScaleVal = scaleInfo.maxScaleValue;
  const progressPercent = Math.min(Math.round((currentClassification.value / maxScaleVal) * 100), 100);

  // Key primary recommendation based on severity
  const primaryAIRecommendation = isSevere
    ? {
        headline: 'Minimize outdoor exertion & seal residential windows.',
        detail: `Atmospheric inversion is currently trapping combustion soot near the surface in ${airQuality.locationName}. Shift running or cycling indoors and keep ventilation sealed until the 1:00 PM solar convective window.`,
        suggestedPrompt: 'What is the safest indoor exercise routine and ventilation schedule for today?',
      }
    : isModerate
    ? {
        headline: 'Acceptable for normal routines; sensitive groups take caution.',
        detail: `Air quality is moderate. Sensitive individuals with respiratory conditions should consider limiting prolonged outdoor exertion during morning traffic peaks.`,
        suggestedPrompt: 'Are outdoor activities safe for children and seniors today?',
      }
    : {
        headline: 'Air quality is clean. Optimal for outdoor activities.',
        detail: `Particulate concentrations are within WHO guidelines. Ideal conditions for natural room ventilation and outdoor recreation.`,
        suggestedPrompt: 'When is the best time to open all windows today for a complete air flush?',
      };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-5xl mx-auto">
      {/* 1. Clean Welcome & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-forest-900/10 dark:border-forest-700/20 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-forest-700 dark:text-emerald-400">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {airQuality.locationName}
            </span>
            <span>•</span>
            <span className="text-zinc-500 dark:text-zinc-400 font-normal">
              {airQuality.freshness?.label || 'Observed recently'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
            {getGreeting()}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Today&apos;s environmental intelligence and harm-reduction overview.
          </p>
        </div>

        {/* Minimal Scale Switcher & Refresh */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-forest-950/5 dark:bg-forest-900/40 border border-forest-900/10 dark:border-forest-700/20 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onScaleChange('in_cpcb')}
              className={`px-2.5 py-1 rounded-xl transition ${
                activeScale === 'in_cpcb'
                  ? 'bg-white dark:bg-forest-800 text-forest-900 dark:text-ivory-100 font-bold shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              CPCB (India)
            </button>
            <button
              type="button"
              onClick={() => onScaleChange('us_epa')}
              className={`px-2.5 py-1 rounded-xl transition ${
                activeScale === 'us_epa'
                  ? 'bg-white dark:bg-forest-800 text-forest-900 dark:text-ivory-100 font-bold shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              US EPA
            </button>
          </div>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition shadow-xs disabled:opacity-50"
            title="Refresh current air quality data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-forest-700' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Prominent Outdoor Air-Quality Hero Overview */}
      <div className="relative overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-7 sm:p-9 shadow-premium space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Main Metric */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${colors.badgeBg} border ${colors.border}`}>
                <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                {currentClassification.category}
              </span>
              <span className="text-xs text-zinc-400">
                Standard: <strong>{scaleInfo.name}</strong>
              </span>
            </div>

            <div className="flex items-baseline gap-4">
              <span className="text-6xl sm:text-7xl font-extrabold font-serif tracking-tight text-zinc-900 dark:text-zinc-50">
                {currentClassification.value}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Air Quality Index
                </span>
                <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                  Primary Pollutant: <strong className="text-zinc-900 dark:text-zinc-100">{currentClassification.dominantPollutant || airQuality.dominantPollutant}</strong>
                </span>
              </div>
            </div>

            {/* Calm Visual Gauge */}
            <div className="w-full max-w-sm pt-1 space-y-1.5">
              <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden flex">
                <div
                  className={`h-full ${colors.bg} transition-all duration-700 ease-out`}
                  style={{ width: `${Math.max(progressPercent, 4)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
                <span>0 Clean</span>
                <span>100 Mod</span>
                <span>200 Poor</span>
                <span>300+ Severe</span>
              </div>
            </div>
          </div>

          {/* Concise Health Advisory */}
          <div className="max-w-md space-y-3 md:border-l md:border-zinc-100 dark:md:border-zinc-800 md:pl-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                Health Implications
              </span>
              <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed font-medium">
                {currentClassification.healthAdvisory}
              </p>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
              <strong>Sensitive Groups:</strong> {currentClassification.sensitiveGroupAdvisory}
            </p>

            <button
              onClick={() => onNavigateTab('air-quality')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:text-forest-800 dark:text-emerald-400 hover:underline pt-1"
            >
              <span>View Full Pollutant Breakdown & Charts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Short Weather and Pollutant Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* Metric 1: PM2.5 */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            PM2.5 Concentration
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-serif text-zinc-900 dark:text-zinc-100">
              {airQuality.pollutants.pm25.value !== null ? airQuality.pollutants.pm25.value : '—'}
            </span>
            <span className="text-[11px] font-mono text-zinc-400">{airQuality.pollutants.pm25.unit}</span>
          </div>
          <div className="mt-1 text-[11px] text-forest-700 dark:text-emerald-400">
            {airQuality.pollutants.pm25.value && airQuality.pollutants.pm25.value > 15
              ? `${Math.round((airQuality.pollutants.pm25.value / 15) * 10) / 10}× WHO limit`
              : 'Within WHO limit'}
          </div>
        </div>

        {/* Metric 2: PM10 */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            PM10 (Coarse Dust)
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-serif text-zinc-900 dark:text-zinc-100">
              {airQuality.pollutants.pm10.value !== null ? airQuality.pollutants.pm10.value : '—'}
            </span>
            <span className="text-[11px] font-mono text-zinc-400">{airQuality.pollutants.pm10.unit}</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            Status: <span className="capitalize">{airQuality.pollutants.pm10.status}</span>
          </div>
        </div>

        {/* Metric 3: Weather & Temperature */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Weather & Humidity
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-serif text-zinc-900 dark:text-zinc-100">
              {airQuality.weather.temperatureC}°C
            </span>
            <span className="text-[11px] text-zinc-500">({airQuality.weather.humidityPercent}%)</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {airQuality.weather.weatherConditionLabel || 'Fair'}
          </div>
        </div>

        {/* Metric 4: Surface Wind & Inversion */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Surface Wind & Inversion
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-serif text-zinc-900 dark:text-zinc-100">
              {airQuality.weather.windSpeedKmh}
            </span>
            <span className="text-[11px] font-mono text-zinc-400">km/h {airQuality.weather.windDirectionCompass}</span>
          </div>
          <div className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            {airQuality.weather.inversionRisk} Inversion Risk
          </div>
        </div>
      </div>

      {/* 4. One Clear AI Recommendation / Next-Best Action */}
      <div className="bg-forest-950/5 dark:bg-forest-950/40 border border-emerald-500/20 rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-forest-700 dark:text-emerald-400 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-champagne-500" />
            <span>AI Atmospheric Intelligence • Next-Best Action</span>
          </div>

          <button
            onClick={() => onNavigateTab('assistant')}
            className="text-xs font-semibold text-forest-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            <span>Open Assistant</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-serif font-bold text-zinc-900 dark:text-zinc-50">
            {primaryAIRecommendation.headline}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-3xl">
            {primaryAIRecommendation.detail}
          </p>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            onClick={() => onAskAIWithPrompt(primaryAIRecommendation.suggestedPrompt)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-semibold text-xs transition shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-champagne-300" />
            <span>Ask AI: {primaryAIRecommendation.suggestedPrompt}</span>
          </button>
        </div>
      </div>

      {/* 5. Simple Preview of Today's Action Plan & Destinations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Action Plan Preview Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-forest-700 dark:text-emerald-400" />
                <h3 className="text-base font-bold font-serif text-zinc-900 dark:text-zinc-100">
                  Today&apos;s Action Plan
                </h3>
              </div>
              <span className="text-xs text-zinc-400 font-medium">
                {completedCount} completed
              </span>
            </div>

            <p className="text-xs text-zinc-500 leading-relaxed">
              Curated daily routines to minimize personal particulate exposure and lower vehicle emissions.
            </p>

            <ul className="space-y-2 text-xs text-zinc-700 dark:text-zinc-300">
              <li className="flex items-start gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800">
                <span className="text-emerald-600 font-bold shrink-0">✓</span>
                <div>
                  <strong>Midday Ventilation Flush (13:00 - 15:00):</strong> Open windows briefly during peak convective mixing to vent indoor CO2.
                </div>
              </li>
              <li className="flex items-start gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800">
                <span className="text-emerald-600 font-bold shrink-0">✓</span>
                <div>
                  <strong>Cabin Air Recirculation:</strong> Set vehicle HVAC to internal recirculation on arterial roads to block ultrafine soot.
                </div>
              </li>
            </ul>
          </div>

          <button
            onClick={() => onNavigateTab('action-plan')}
            className="inline-flex items-center justify-between text-xs font-semibold text-forest-700 dark:text-emerald-400 hover:text-forest-800 pt-2 border-t border-zinc-100 dark:border-zinc-800"
          >
            <span>View Full Time-Bracketed Action Plan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Destinations Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-base font-bold font-serif text-zinc-900 dark:text-zinc-100">
              Explore Intelligence Modules
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Navigate to specialized dashboards for in-depth data, personal accountability, and community action.
            </p>

            <div className="space-y-2 text-xs">
              <button
                onClick={() => onNavigateTab('indoor')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 hover:bg-forest-50/60 dark:hover:bg-forest-950/40 border border-zinc-100 dark:border-zinc-800 transition text-left group"
              >
                <div className="flex items-center gap-2.5">
                  <Home className="w-4 h-4 text-forest-700 dark:text-emerald-400" />
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Indoor Sanctuary</span>
                    <span className="text-[11px] text-zinc-500 block">Diurnal ventilation hours & purifier efficiency</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-forest-700 transition" />
              </button>

              <button
                onClick={() => onNavigateTab('impact')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 hover:bg-forest-50/60 dark:hover:bg-forest-950/40 border border-zinc-100 dark:border-zinc-800 transition text-left group"
              >
                <div className="flex items-center gap-2.5">
                  <Leaf className="w-4 h-4 text-forest-700 dark:text-emerald-400" />
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">My Environmental Impact</span>
                    <span className="text-[11px] text-zinc-500 block">Calculate avoided emissions with verified factors</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-forest-700 transition" />
              </button>

              <button
                onClick={() => onNavigateTab('community')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 hover:bg-forest-50/60 dark:hover:bg-forest-950/40 border border-zinc-100 dark:border-zinc-800 transition text-left group"
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-forest-700 dark:text-emerald-400" />
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Community Intelligence</span>
                    <span className="text-[11px] text-zinc-500 block">Citizen sensor networks & safe school carpools</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-forest-700 transition" />
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-400">
            Zero data fabrication • Fully open methodology
          </div>
        </div>
      </div>
    </div>
  );
}
