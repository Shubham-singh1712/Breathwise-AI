'use client';

import React, { useState } from 'react';
import { AirQualityData } from '@/lib/types';
import type { CpcbStationObservation } from '@/lib/types-cpcb';
import type { CommuteSimulatorInsight } from '../impact/CommuteSimulator';
import { useProfile } from '../profile/ProfileContext';
import { Home, Bike, Users, Leaf, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';

interface SolutionsSectionProps {
  airQuality: AirQualityData;
  stationContext?: CpcbStationObservation | null;
  commuteInsight?: CommuteSimulatorInsight | null;
  onAskAIWithPrompt: (prompt: string) => void;
  onNavigateTab: (tab: 'air-quality' | 'assistant' | 'impact' | 'indoor' | 'action-plan') => void;
}

type SolutionCategory = 'indoor' | 'commute' | 'family' | 'sustainable';

export function SolutionsSection({
  airQuality,
  stationContext,
  commuteInsight,
  onAskAIWithPrompt,
  onNavigateTab,
}: SolutionsSectionProps) {
  const { profile } = useProfile();
  const [activeCategory, setActiveCategory] = useState<SolutionCategory>('indoor');

  const categories: Array<{
    id: SolutionCategory;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'indoor', title: 'Indoor Air', subtitle: 'Ventilation, filtration and cooking pollution', icon: Home },
    { id: 'commute', title: 'Smart Commute', subtitle: 'Lower exposure and lower-emission travel', icon: Bike },
    { id: 'family', title: 'Family Wellness', subtitle: 'School, activity and vulnerable-group routines', icon: Users },
    { id: 'sustainable', title: 'Sustainable Choices', subtitle: 'Practical everyday pollution reduction', icon: Leaf },
  ];

  const isHighRisk =
    airQuality.severity === 'Very Poor' ||
    airQuality.severity === 'Severe' ||
    airQuality.severity === 'Very Unhealthy' ||
    airQuality.severity === 'Hazardous';

  const categoryActions: Record<SolutionCategory, Array<{
    title: string;
    problem: string;
    action: string;
    reason: string;
    benefit: string;
    assumption: string;
  }>> = {
    indoor: [
      {
        title: 'Use filtration without sealing for excessive CO2',
        problem: 'Outdoor PM2.5 can enter living spaces.',
        action: profile.personalPreferences.hasHomeAirPurifier
          ? 'Run the HEPA purifier in occupied rooms and keep doors closed.'
          : 'Move to the lowest-exposure room and consider a correctly rated HEPA filter.',
        reason: `The current observation for ${airQuality.locationName} is ${airQuality.aqi} (${airQuality.severity}).`,
        benefit: 'Reduces indoor particulate exposure, subject to room size and purifier placement.',
        assumption: 'Effect depends on actual clean-air delivery rate and room conditions.',
      },
      {
        title: 'Ventilate only with a verified lower-pollution window',
        problem: 'Morning and evening inversions can increase outdoor infiltration.',
        action: isHighRisk
          ? 'Keep external openings closed; briefly ventilate only after checking a current local observation.'
          : 'Use the shortest practical midday ventilation period and monitor indoor symptoms.',
        reason: 'Outdoor timing guidance is an estimate derived from the current AQI and diurnal pollution pattern.',
        benefit: 'Reduces stale indoor air while limiting polluted outdoor air entry.',
        assumption: 'No indoor PM2.5 or CO2 sensor reading is available, so this is not a measured indoor-safe result.',
      },
      {
        title: 'Reduce cooking and dust emissions',
        problem: 'Burning and resuspension can elevate indoor particles.',
        action: 'Use exhaust ventilation, avoid indoor smoking or burning, cover food and clean damp surfaces.',
        reason: 'These sources create indoor pollution independent of outdoor AQI.',
        benefit: 'Lowers controllable indoor source emissions.',
        assumption: 'No measured indoor source concentration is assumed.',
      },
    ],
    commute: [
      {
        title: 'Avoid solo cold-idling vehicle trips',
        problem: 'Short vehicle trips add local emissions and roadside exposure.',
        action: profile.commuteMethod === 'remote_work'
          ? 'Keep the remote-work option if it is feasible today.'
          : 'Consolidate essential trips and use public transport or carpooling where practical.',
        reason: `Your preferred commute is ${profile.commuteMethod}.`,
        benefit: 'May reduce vehicle emissions and personal roadside exposure.',
        assumption: 'No live route traffic or roadside AQI route data is used.',
      },
      {
        title: 'Reduce physical exposure while commuting',
        problem: 'Walking and cycling may increase inhaled air volume.',
        action: isHighRisk
          ? 'Avoid strenuous cycling or walking beside traffic; use closed mass transit with a properly fitted respirator if necessary.'
          : 'Choose quieter streets and avoid the densest traffic periods.',
        reason: 'Commute exposure depends on pollution level and exertion.',
        benefit: 'Reduces inhaled pollutant dose and roadside exposure.',
        assumption: 'No road-segment pollution measurement is available.',
      },
      {
        title: 'Share or eliminate unnecessary trips',
        problem: 'Repeated trips increase congestion and emissions.',
        action: 'Plan errands together, work remotely for suitable tasks and reduce cold-start trips.',
        reason: 'Trip elimination directly removes the avoided journey emissions.',
        benefit: 'Can reduce trip emissions and time in polluted roadside conditions.',
        assumption: 'Any CO2e result remains an estimate based on recorded distance and reference factors.',
      },
    ],
    family: [
      {
        title: 'Reduce vulnerable-member outdoor exposure',
        problem: 'Children, elderly members and people with respiratory or heart conditions may be more sensitive.',
        action: 'Keep unnecessary outdoor activity short and use indoor alternatives during high-risk periods.',
        reason: 'Household vulnerability factors are present in the selected profile.',
        benefit: 'Reduces exposure duration and exertion.',
        assumption: 'This is general risk reduction, not medical diagnosis or advice.',
      },
      {
        title: 'Plan a pollution-aware school commute',
        problem: 'Morning traffic and inversion timing may increase roadside exposure.',
        action: 'Use a planned pickup point away from idling traffic and avoid the busiest roadside queue.',
        reason: 'The family profile indicates children may be present.',
        benefit: 'Reduces roadside waiting time and local vehicle exposure.',
        assumption: 'No live school-route pollution readings are available.',
      },
      {
        title: 'Prepare a filtered indoor fallback',
        problem: 'Outdoor activity may need to be suspended suddenly.',
        action: 'Use a clean room, keep needed inhalers or medical plans according to a clinician, and establish a daily indoor activity alternative.',
        reason: `Current severity is ${airQuality.severity}.`,
        benefit: 'Creates a practical exposure-reduction plan.',
        assumption: 'Medical guidance should come from the household clinician.',
      },
    ],
    sustainable: [
      {
        title: 'Eliminate or consolidate vehicle use',
        problem: 'Extra vehicle trips add avoidable combustion emissions.',
        action: 'Combine errands, choose remote work for suitable work and share trips when feasible.',
        reason: 'The action removes or reduces an avoidable journey.',
        benefit: 'Estimated avoided emissions can be calculated when distance and baseline mode are recorded.',
        assumption: 'Results are not city-AQI reductions and require explicit completed-action records.',
      },
      {
        title: 'Reduce energy waste',
        problem: 'Energy use can be linked with regional power generation emissions.',
        action: 'Switch off unused heating/cooling, use efficient modes and maintain appliances.',
        reason: 'Efficient operation reduces energy demand.',
        benefit: 'May reduce energy use and associated emissions.',
        assumption: 'No measured household energy or grid-carbon factor is used.',
      },
      {
        title: 'Reduce waste and open burning',
        problem: 'Open burning creates concentrated particulate emissions.',
        action: 'Separate waste, compost suitable organics and never burn leaves or rubbish.',
        reason: 'Combustion releases immediate local pollution.',
        benefit: 'Prevents local smoke and particulate exposure.',
        assumption: 'No fire or waste-burning sensor verification is used.',
      },
    ],
  };

  const active = categories.find((category) => category.id === activeCategory)!;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-6xl mx-auto">
      <section className="border-b border-[#F0EFE6]/10 pb-5">
        <span className="text-xs font-mono uppercase tracking-widest text-[#9BAF9C]">Solutions Centre</span>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#F0EFE6]">Practical pollution solutions</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9BAF9C]">
          Structured actions for {airQuality.locationName}, using the current {airQuality.activeScale} reading and your lifestyle profile.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => {
          const Icon = category.icon;
          const selected = activeCategory === category.id;
          return (
            <button
              type="button"
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                selected
                  ? 'border-[#477B60] bg-[#10231D]/80'
                  : 'border-[#F0EFE6]/10 bg-[#0B1420]/70 hover:border-[#477B60]/50'
              }`}
            >
              <Icon className="h-5 w-5 text-[#78A8CE]" />
              <div className="mt-3 font-serif text-base font-bold">{category.title}</div>
              <div className="mt-1 text-xs leading-relaxed text-[#9BAF9C]">{category.subtitle}</div>
            </button>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-3">
          {categoryActions[activeCategory].map((action) => (
            <article key={action.title} className="rounded-2xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#477B60]" />
                <div>
                  <h2 className="font-serif text-lg font-bold">{action.title}</h2>
                  <p className="mt-2 text-xs text-[#9BAF9C]"><strong className="text-[#F0EFE6]">Problem:</strong> {action.problem}</p>
                  <p className="mt-2 text-sm text-[#F0EFE6]"><strong>Recommended action:</strong> {action.action}</p>
                  <p className="mt-2 text-xs text-[#9BAF9C]"><strong className="text-[#F0EFE6]">Why:</strong> {action.reason}</p>
                  <p className="mt-2 text-xs text-[#9BAF9C]"><strong className="text-[#F0EFE6]">Expected benefit:</strong> {action.benefit}</p>
                  <p className="mt-2 text-[11px] text-[#9BAF9C]"><strong className="text-[#F0EFE6]">Evidence/assumption:</strong> {action.assumption}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="h-fit rounded-2xl border border-[#477B60]/30 bg-[#10231D]/55 p-5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9BAF9C]">
            <ShieldCheck className="h-4 w-4 text-[#477B60]" />
            {active.title}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#F0EFE6]">
            Current reading: <strong>{airQuality.aqi}</strong> {airQuality.severity} in{' '}
            <strong>{stationContext ? `${stationContext.city} (${stationContext.stationName})` : airQuality.locationName}</strong>.
          </p>
          {airQuality.weather && (
            <p className="mt-2 text-xs text-[#9BAF9C]">
              Ambient weather: {airQuality.weather.temperatureC}°C · RH {airQuality.weather.humidityPercent}% · Wind {airQuality.weather.windSpeedKmh} km/h.
            </p>
          )}
          {commuteInsight && (
            <div className="mt-3 rounded-xl border border-[#477B60]/30 bg-[#080D12]/60 p-3 text-xs text-[#9BAF9C] space-y-1">
              <div className="font-semibold text-[#F0EFE6]">Active Commute Simulation</div>
              <div>
                {commuteInsight.currentModeLabel} → {commuteInsight.alternativeModeLabel} ({commuteInsight.period})
              </div>
              <div className="font-mono text-[#78A8CE]">
                {commuteInsight.emissionsSavedKg ?? 0} kg CO2e · ₹{Math.round(commuteInsight.costSavedInr)} saved
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              onAskAIWithPrompt(
                `Given the current ${airQuality.activeScale} reading of ${airQuality.aqi} (${airQuality.severity}) in ${stationContext ? `${stationContext.stationName}, ${stationContext.city}` : airQuality.locationName}${stationContext?.dominantPollutant ? ` (dominant pollutant: ${stationContext.dominantPollutant})` : ''}, help me choose the safest ${active.title.toLowerCase()} action for today.`
              )
            }
            className="mt-5 inline-flex w-full items-center justify-between rounded-xl bg-[#477B60] px-4 py-3 text-xs font-semibold text-white"
          >
            Ask the AI about this category
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab(activeCategory === 'commute' ? 'impact' : activeCategory === 'indoor' ? 'indoor' : 'action-plan')}
            className="mt-2 inline-flex w-full items-center justify-between rounded-xl border border-[#F0EFE6]/10 px-4 py-3 text-xs font-semibold text-[#F0EFE6]"
          >
            {activeCategory === 'commute' ? 'Open commute simulator' : 'Open complete plan'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </section>
    </div>
  );
}
