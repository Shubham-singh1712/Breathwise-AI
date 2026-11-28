'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Wind,
  MapPin,
  ArrowRight,
  Bot,
  Activity,
  Sparkles,
  Clock,
  ShieldCheck,
  Leaf,
  Users,
  Radio,
  CheckCircle2,
  Compass
} from 'lucide-react';
import { InteractiveGlobe } from './InteractiveGlobe';
import { CpcbStation } from '@/lib/data/verifiedStations';
import type { CpcbStationObservation } from '@/lib/types-cpcb';
import type { LocationSearchResult } from '@/lib/services/geocodingService';
import type { ActiveTab } from '@/components/Navigation';

interface LandingSectionProps {
  onExploreDashboard: () => void;
  onSelectScenario: (scenarioKey: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  currentAqi: number;
  currentLocationName: string;
  currentCoordinates?: { lat: number; lng: number };
  currentLocation?: LocationSearchResult;
}

/** Convert a live CpcbStationObservation to CpcbStation shape for display */
function observationToStation(obs: CpcbStationObservation): CpcbStation {
  const aqi = obs.aqiValue ?? 0;
  const category = (obs.aqiCategory as CpcbStation['cpcbCategory']) ?? 'Moderate';
  const dominant = (obs.dominantPollutant ?? 'PM2.5') as CpcbStation['dominantPollutant'];
  const pm25 = obs.pollutantMeasurements['PM2.5']?.avg;
  const pm10 = obs.pollutantMeasurements['PM10']?.avg;
  const pollutantValue = pm25 ?? pm10 ?? 0;

  return {
    id: obs.stationId,
    stationName: obs.stationName,
    city: obs.city,
    state: obs.state,
    country: obs.country,
    flag: '🇮🇳',
    lat: obs.latitude,
    lng: obs.longitude,
    cpcbAqi: aqi,
    cpcbCategory: category,
    dominantPollutant: dominant,
    pollutantValue,
    pollutantUnit: 'µg/m³',
    tempC: 0,
    humidity: 0,
    windSpeed: 0,
    observationTime: obs.freshnessStatus === 'live' ? 'Live CPCB Feed' : obs.freshnessStatus,
    status: obs.freshnessStatus === 'stale' ? 'stale' : 'available',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'CPCB',
    source: 'live_cpcb',
  };
}

export function LandingSection({
  onExploreDashboard,
  onSelectScenario,
  onNavigateTab,
  currentAqi,
  currentLocationName,
  currentCoordinates,
  currentLocation,
}: LandingSectionProps) {
  // Find station matching currentLocationName from VERIFIED_CPCB_STATIONS, or generate a truthful location-based station
  const findMatchingStation = (locName: string, coords?: { lat: number; lng: number }): CpcbStation => {
    const cleanName = (locName || '').toLowerCase().trim();
    const lat = coords?.lat ?? 51.5074;
    const lng = coords?.lng ?? -0.1278;
    const isIndia = lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98;

    return {
      id: `local-${cleanName.replace(/[^a-z0-9]+/g, '-')}`,
      stationName: 'No verified CPCB monitoring station is currently available for this location.',
      city: locName.split(',')[0].trim(),
      state: isIndia ? 'Regional Telemetry' : 'Global Atmospheric Network',
      country: isIndia ? 'India' : 'International',
      flag: isIndia ? '🇮🇳' : '🌐',
      lat,
      lng,
      cpcbAqi: 0,
      cpcbCategory: 'Good',
      dominantPollutant: 'PM2.5',
      pollutantValue: 0,
      pollutantUnit: 'µg/m³',
      tempC: 18,
      humidity: 65,
      windSpeed: 10.5,
      observationTime: 'Location fallback — not a live station observation',
      status: 'offline',
      stationType: isIndia ? 'CAAQMS (Continuous)' : 'Baseline Reference',
      monitoringAgency: isIndia ? 'CPCB' : 'WHO Global',
      source: 'static_fallback',
    };
  };

  const [selectedStation, setSelectedStation] = useState<CpcbStation>(() =>
    findMatchingStation(currentLocationName, currentCoordinates)
  );
  const [liveStations, setLiveStations] = useState<CpcbStation[]>([]);
  const [alternativeStations, setAlternativeStations] = useState<CpcbStation[]>([]);
  const [liveDataStatus, setLiveDataStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [currentTime, setCurrentTime] = useState<string>('Live CPCB Feed');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())} IST • ${pad(now.getDate())} Nov`;
      setCurrentTime(timeStr);
    };
    updateTime();
    const timer = setInterval(updateTime, 30000);
    return () => clearInterval(timer);
  }, []);

  // Whenever currentLocationName or currentCoordinates changes, update selectedStation and query real CPCB stations
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    // 1. Immediately sync fallback station for the selected location
    const matchedFallback = findMatchingStation(currentLocationName, currentCoordinates);
    setSelectedStation(matchedFallback);

    // 2. Fetch live CPCB stations for this specific location
    async function loadLocationStations() {
      setLiveDataStatus('loading');
      try {
        let apiUrl = '';
        const cityName = currentLocation?.city || currentLocationName.split(',')[0].trim();
        const stateName = currentLocation?.state;

        if (currentCoordinates && currentCoordinates.lat && currentCoordinates.lng) {
          const { lat, lng } = currentCoordinates;
          if (lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98) {
            const params = new URLSearchParams();
            if (stateName) params.set('state', stateName);
            apiUrl = `/api/air-quality/city/${encodeURIComponent(cityName)}${params.toString() ? `?${params.toString()}` : ''}`;
          }
        }

        if (!apiUrl && cityName) {
          // If within India or checking Indian CPCB registry by city:
          apiUrl = `/api/air-quality/city/${encodeURIComponent(cityName)}`;
        }

        if (!apiUrl) {
          setLiveDataStatus('fallback');
          return;
        }

        const res = await fetch(apiUrl, { signal: controller.signal });
        if (!res.ok || cancelled) {
          if (!cancelled) setLiveDataStatus('fallback');
          return;
        }

        const json = await res.json();
        const observations: CpcbStationObservation[] = json.data ?? [];
        const alternativeObservations: Array<CpcbStationObservation & { distanceKm?: number }> = json.alternatives ?? [];

        if (observations.length > 0 && !cancelled) {
          const converted = observations.map(observationToStation);
          const alternatives = alternativeObservations.map((obs) => ({
            ...observationToStation(obs),
            distanceKm: obs.distanceKm,
            isAlternative: true,
          }));
          setLiveStations(converted);
          setAlternativeStations(alternatives);
          setSelectedStation(converted[0]);
          setLiveDataStatus('live');
        } else if (!cancelled) {
          setLiveDataStatus('fallback');
        }
      } catch {
        if (!cancelled) setLiveDataStatus('fallback');
      }
    }

    loadLocationStations();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [currentLocationName, currentCoordinates, currentLocation?.city, currentLocation?.state]);

  const handleStationSelect = (station: CpcbStation) => {
    setSelectedStation(station);
    if (station.demoKey) {
      onSelectScenario(station.demoKey);
    }
  };

  // Use live API stations when available, fallback to static list
  const displayStations = liveDataStatus === 'live' && liveStations.length > 0
    ? liveStations
    : [];

  const getAqiColor = (aqi: number) => {
    if (aqi <= 50) return '#10b981';
    if (aqi <= 100) return '#477B60';
    if (aqi <= 200) return '#f59e0b';
    if (aqi <= 300) return '#ea580c';
    if (aqi <= 400) return '#e11d48';
    return '#881337';
  };

  return (
    <div className="relative overflow-x-hidden text-[#F0EFE6] min-h-[calc(100vh-80px)] animate-in fade-in duration-700">
      {/* Deep Atmospheric Background Vignette */}
      <div className="absolute -top-32 -left-32 w-[650px] h-[650px] rounded-full bg-[#10231D]/25 blur-[140px] pointer-events-none" />
      <div className="absolute top-1/4 -right-32 w-[600px] h-[600px] rounded-full bg-[#0B1420]/40 blur-[150px] pointer-events-none" />

      {/* =========================================================================
          HERO SECTION — EDITORIAL CINEMATIC EARTH-AT-NIGHT EXPERIENCE
          ========================================================================= */}
      <section className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-center pt-4 sm:pt-6">
        {/* LEFT COLUMN: Editorial Typography, Vision, Actions */}
        <div className="order-2 md:order-1 md:col-span-6 space-y-6 lg:space-y-8">

          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10231D]/80 border border-[#477B60]/30 text-xs text-[#9BAF9C] font-mono tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="uppercase font-semibold">Earth Intelligence</span>
            <span className="text-[#F0EFE6]/30">•</span>
            <span>{liveDataStatus === 'live' ? 'Live CPCB Station Data' : 'CPCB / Demonstration Fallback'}</span>
          </div>

          {/* Large Editorial Headline */}
          <div className="space-y-3">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight text-[#F0EFE6] leading-[1.08]">
              The Planetary Breath, <span className="italic font-normal text-[#9BAF9C]">Measured in Real Time.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#9BAF9C] font-sans font-light leading-relaxed max-w-xl">
              Continuous particulate telemetry, boundary layer meteorological physics, and verified CPCB ground monitoring synthesized into personalized respiratory defense.
            </p>
          </div>

          {/* Subtle Live Environmental Status Indicator */}
          <div className="p-4 rounded-2xl bg-[#0B1420]/80 border border-[#F0EFE6]/10 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-[#9BAF9C]">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-400" />
                <span>{selectedStation.stationName}</span>
              </span>
              <span>{currentTime}</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="px-3 py-1 rounded-xl font-mono font-bold text-lg text-white"
                  style={{ backgroundColor: getAqiColor(selectedStation.cpcbAqi) }}
                >
                  {selectedStation.cpcbAqi}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#F0EFE6]">
                    CPCB NAQI: {selectedStation.cpcbCategory}
                  </div>
                  <div className="text-xs text-[#9BAF9C] font-mono">
                    Dominant: {selectedStation.dominantPollutant} ({selectedStation.pollutantValue} {selectedStation.pollutantUnit})
                  </div>
                </div>
              </div>

              <div className="text-right text-xs font-mono text-[#9BAF9C] hidden sm:block">
                <div>Wind: {selectedStation.windSpeed} km/h</div>
                <div>Temp: {selectedStation.tempC}°C</div>
              </div>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onExploreDashboard}
              className="px-6 py-3.5 rounded-full bg-[#10231D] hover:bg-[#16352b] text-[#F0EFE6] font-semibold text-sm transition-all border border-[#477B60]/40 shadow-xl shadow-[#10231D]/40 flex items-center gap-2 group"
            >
              <span>Explore Air Quality Telemetry</span>
              <ArrowRight className="w-4 h-4 text-[#9BAF9C] group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('assistant')}
              className="px-5 py-3.5 rounded-full bg-[#0B1420] hover:bg-[#122033] text-[#F0EFE6] font-medium text-sm transition border border-[#F0EFE6]/10 flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-[#78A8CE]" />
              <span>Consult AI Assistant</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Cinematic Earth-at-Night 3D Visualization */}
        <div className="order-1 md:order-2 md:col-span-6 flex flex-col items-center justify-center relative w-full">
          <InteractiveGlobe
            currentLocationName={selectedStation.city || currentLocationName}
            currentAqi={selectedStation.cpcbAqi}
            currentCoordinates={{ lat: selectedStation.lat, lng: selectedStation.lng }}
            stations={displayStations}
            onSelectCity={(city) => {
              const matched = displayStations.find(s => s.id === city.id) || displayStations[0];
              handleStationSelect(matched);
            }}
            onExploreDetails={onExploreDashboard}
          />
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: VERIFIED CPCB MONITORING STATIONS MATRIX
          ========================================================================= */}
      <section className="space-y-6 mt-16 sm:mt-20 pt-8 border-t border-[#F0EFE6]/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#9BAF9C] mb-1">
              Ground Instrumentation Network
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F0EFE6]">
              {liveDataStatus === 'live' ? 'Live CPCB Station Data' : 'Static Demonstration CAAQMS Records'}
            </h2>
          </div>
          <p className="text-xs text-[#9BAF9C] max-w-sm font-sans">
            {liveDataStatus === 'live'
              ? 'Real-time data from official CPCB monitoring stations via data.gov.in. AQI calculated using CPCB National AQI Methodology.'
              : 'Continuous ground observations synchronized with the Central Pollution Control Board national telemetry index.'
            }
          </p>
        </div>

        {/* Station Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayStations.slice(0, 8).map((station) => {
            const isSelected = station.id === selectedStation.id;
            const aqiColor = getAqiColor(station.cpcbAqi);

            return (
              <button
                key={station.id}
                type="button"
                onClick={() => handleStationSelect(station)}
                className={`p-4 rounded-2xl text-left transition-all border ${isSelected
                  ? 'bg-[#10231D]/90 border-[#477B60] shadow-lg shadow-[#10231D]/50'
                  : 'bg-[#0B1420]/75 hover:bg-[#122033]/85 border-[#F0EFE6]/10'
                  }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono text-[#9BAF9C] truncate max-w-[130px]">
                    {station.city}
                  </span>
                  <span
                    className="font-mono font-bold px-2 py-0.5 rounded text-[11px] text-white"
                    style={{ backgroundColor: aqiColor }}
                  >
                    {station.cpcbAqi}
                  </span>
                </div>

                <div className="font-serif font-bold text-sm text-[#F0EFE6] truncate">
                  {station.stationName}
                </div>

                <div className="mt-2 pt-2 border-t border-[#F0EFE6]/10 flex items-center justify-between text-[11px] text-[#9BAF9C] font-mono">
                  <span>{station.dominantPollutant} Dominant</span>
                  <span className="flex items-center gap-1 text-[#F0EFE6]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          station.status === 'available'
                            ? aqiColor
                            : station.status === 'stale'
                              ? '#f59e0b'
                              : '#64748b',
                      }}
                    />
                    {station.status === 'available' ? 'Live' : 'Stale'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {liveDataStatus !== 'loading' && displayStations.length === 0 && (
          <div className="rounded-2xl border border-[#F0EFE6]/10 bg-[#0B1420]/75 p-5 text-sm text-[#9BAF9C]">
            No verified CPCB monitoring station is currently available for this location.
          </div>
        )}
        {alternativeStations.length > 0 && (
          <div className="rounded-2xl border border-amber-500/20 bg-amber-950/10 p-4">
            <div className="text-xs font-semibold text-amber-300 mb-2">Nearby alternative stations (outside the selected city)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {alternativeStations.slice(0, 6).map((station) => (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => handleStationSelect(station)}
                  className="text-left rounded-xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-3"
                >
                  <div className="text-xs text-[#F0EFE6] font-semibold">{station.stationName}</div>
                  <div className="mt-1 text-[11px] text-[#9BAF9C]">
                    {station.city}, {station.state} — {station.distanceKm?.toFixed(1)} km away
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* =========================================================================
          SECTION 3: AI RESPIRATORY COMPANION (Contextual Environmental Intelligence)
          ========================================================================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-8 border-t border-[#F0EFE6]/10">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#78A8CE] tracking-wider uppercase">
            <Bot className="w-4 h-4" />
            <span>AI Health Intelligence Engine</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#F0EFE6] leading-tight">
            From atmospheric telemetry to personal defense.
          </h2>

          <p className="text-sm text-[#9BAF9C] leading-relaxed font-sans">
            BreatheWise couples boundary layer meteorology, nocturnal thermal inversions, and your daily lifestyle profile to generate deterministic harm-reduction strategies.
          </p>

          <button
            type="button"
            onClick={() => onNavigateTab('assistant')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#9BAF9C] hover:text-[#F0EFE6] pt-2 transition group"
          >
            <span>Consult BreatheWise Assistant</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="lg:col-span-7">
          {/* Editorial Case Study Card */}
          <div className="rounded-3xl bg-[#0B1420]/85 border border-[#F0EFE6]/12 p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0EFE6]/10 text-xs font-mono text-[#9BAF9C]">
              <span>SAMPLE AI INTELLIGENCE RUN</span>
              <span className="text-emerald-400">CPCB CALIBRATED</span>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <span className="font-mono text-[#78A8CE] uppercase tracking-wider text-[11px] block">
                  1. Environmental Diagnosis
                </span>
                <p className="text-[#F0EFE6] leading-relaxed">
                  Severe nocturnal boundary layer suppression (mixing height &lt; 180m) in Anand Vihar basin trapping fine particulate aerosols beneath cold surface air.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-[#9BAF9C] uppercase tracking-wider text-[11px] block">
                  2. Lifestyle Harm Reduction
                </span>
                <p className="text-[#F0EFE6] leading-relaxed">
                  Postpone outdoor morning cycling until 12:30 IST. Solar heating elevates the inversion ceiling, reducing inhalation of concentrated combustion particulates.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-emerald-400 uppercase tracking-wider text-[11px] block">
                  3. Sustainable Transit Alternative
                </span>
                <p className="text-[#F0EFE6] leading-relaxed">
                  Electrified Blue Line Metro avoids 2.84 kg CO2e vehicular emissions and protects alveolar capillaries from roadside carbon black spikes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: CORE PILLARS (Daily Plan, Indoor Sanctuary, Environmental Ledger)
          ========================================================================= */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-[#F0EFE6]/10">
        {/* Pillar 1: Daily Defense Routine */}
        <div className="p-6 rounded-3xl bg-[#0B1420]/75 border border-[#F0EFE6]/10 space-y-4 flex flex-col justify-between hover:border-[#477B60]/40 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#10231D] text-[#9BAF9C] flex items-center justify-center border border-[#477B60]/30">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#F0EFE6]">
              Daily Action Plan
            </h3>
            <p className="text-xs text-[#9BAF9C] leading-relaxed">
              Hour-by-hour morning, midday, and evening defense routines designed around diurnal atmospheric dispersion cycles.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('action-plan')}
            className="flex items-center justify-between text-xs font-semibold text-[#9BAF9C] hover:text-[#F0EFE6] pt-3 border-t border-[#F0EFE6]/10 transition"
          >
            <span>Review Today&apos;s Schedule</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Pillar 2: Indoor Air Sanctuary */}
        <div className="p-6 rounded-3xl bg-[#0B1420]/75 border border-[#F0EFE6]/10 space-y-4 flex flex-col justify-between hover:border-[#477B60]/40 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0B1420] text-[#78A8CE] flex items-center justify-center border border-[#78A8CE]/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#F0EFE6]">
              Indoor Sanctuary
            </h3>
            <p className="text-xs text-[#9BAF9C] leading-relaxed">
              Diurnal natural ventilation timing, CADR filtration sizing, and cooking source containment to preserve indoor baseline air.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('indoor')}
            className="flex items-center justify-between text-xs font-semibold text-[#78A8CE] hover:text-[#F0EFE6] pt-3 border-t border-[#F0EFE6]/10 transition"
          >
            <span>Optimize Indoor Space</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Pillar 3: Deterministic Impact Ledger */}
        <div className="p-6 rounded-3xl bg-[#0B1420]/75 border border-[#F0EFE6]/10 space-y-4 flex flex-col justify-between hover:border-[#477B60]/40 transition">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#10231D] text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Leaf className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#F0EFE6]">
              Avoided Emissions Ledger
            </h3>
            <p className="text-xs text-[#9BAF9C] leading-relaxed">
              Transparent DEFRA and EPA mathematical models tracking avoided CO2 and particulate emissions from sustainable commute choices.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('impact')}
            className="flex items-center justify-between text-xs font-semibold text-emerald-400 hover:text-[#F0EFE6] pt-3 border-t border-[#F0EFE6]/10 transition"
          >
            <span>Inspect Verified Ledger</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
