'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AirQualityData } from '@/lib/types';
import { DEMO_CITIES } from '@/lib/mock-data';
import { Navigation, ActiveTab } from '@/components/Navigation';
import { LandingSection } from '@/components/landing/LandingSection';
import { LocationSearchResult } from '@/lib/services/geocodingService';
import { BrandLogo } from '@/components/BrandLogo';
import { AQIScaleId } from '@/lib/aqi-classification';
import { useProfile } from '@/components/profile/ProfileContext';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import type { CommuteSimulatorInsight } from '@/components/impact/CommuteSimulator';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

const TabLoadingFallback = () => (
  <div className="py-12 text-center text-xs font-mono text-[#9BAF9C]" role="status">
    Loading section...
  </div>
);

const IndiaCityIntelligenceSection = dynamic(
  () => import('@/components/air-quality/IndiaCityIntelligenceSection').then((m) => m.IndiaCityIntelligenceSection),
  { loading: TabLoadingFallback }
);
const SolutionsSection = dynamic(
  () => import('@/components/solutions/SolutionsSection').then((m) => m.SolutionsSection),
  { loading: TabLoadingFallback }
);
const AssistantSection = dynamic(
  () => import('@/components/assistant/AssistantSection').then((m) => m.AssistantSection),
  { loading: TabLoadingFallback }
);
const ActionPlanSection = dynamic(
  () => import('@/components/action-plan/ActionPlanSection').then((m) => m.ActionPlanSection),
  { loading: TabLoadingFallback }
);
const IndoorQualitySection = dynamic(
  () => import('@/components/indoor/IndoorQualitySection').then((m) => m.IndoorQualitySection),
  { loading: TabLoadingFallback }
);
const ImpactSection = dynamic(
  () => import('@/components/impact/ImpactSection').then((m) => m.ImpactSection),
  { loading: TabLoadingFallback }
);
const CommunitySection = dynamic(
  () => import('@/components/community/CommunitySection').then((m) => m.CommunitySection),
  { loading: TabLoadingFallback }
);
const ProfileSection = dynamic(
  () => import('@/components/profile/ProfileSection').then((m) => m.ProfileSection),
  { loading: TabLoadingFallback }
);

export function HomePageController({ initialTab = 'overview' }: { initialTab?: ActiveTab }) {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  const [activeScale, setActiveScale] = useState<AQIScaleId>('in_cpcb');
  const [airQuality, setAirQuality] = useState<AirQualityData>(DEMO_CITIES['delhi-winter-smog']);
  const [activeScenario, setActiveScenario] = useState<string>('delhi-winter-smog');
  const [isLoading, setIsLoading] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | undefined>(undefined);
  const [selectedCoordinates, setSelectedCoordinates] = useState<{ lat: number; lng: number }>({
    lat: 28.6139,
    lng: 77.2090,
  });
  const [selectedLocation, setSelectedLocation] = useState<LocationSearchResult>({
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    city: 'Delhi',
    state: 'Delhi',
    region: 'National Capital Territory',
    country: 'India',
    countryCode: 'IN',
    lat: 28.6139,
    lng: 77.2090,
  });
  const [selectedStationContext, setSelectedStationContext] = useState<CpcbStationObservation | null>(null);
  const [commuteInsight, setCommuteInsight] = useState<CommuteSimulatorInsight | null>(null);
  const [initialCityHint, setInitialCityHint] = useState<string | undefined>(undefined);
  const lastSyncedStationKeyRef = React.useRef<string | null>(null);
  const telemetryRequestRef = React.useRef<{ controller: AbortController; locationId: string } | null>(null);
  const loadTelemetryRef = React.useRef<(params: {
    lat?: number;
    lng?: number;
    city?: string;
    locationId?: string;
    demoKey?: string;
    scale?: AQIScaleId;
    forceRefresh?: boolean;
  }) => Promise<void>>(async () => {});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cityParam = new URLSearchParams(window.location.search).get('city')?.trim();
    if (cityParam) setInitialCityHint(cityParam);
    if (initialTab !== 'air-quality') {
      void loadTelemetryRef.current({
        lat: cityParam ? undefined : 28.6139,
        lng: cityParam ? undefined : 77.209,
        city: cityParam ? `${cityParam}, India` : 'Delhi, India',
        locationId: cityParam ? `cpcb-${cityParam.toLowerCase().replace(/\s+/g, '-')}` : 'delhi-ncr',
      });
    }
  }, [initialTab]);

  useEffect(() => {
    if (profile?.preferredAqiScale) setActiveScale(profile.preferredAqiScale);
  }, [profile?.preferredAqiScale]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadTelemetry = async (params: {
    lat?: number;
    lng?: number;
    city?: string;
    locationId?: string;
    demoKey?: string;
    scale?: AQIScaleId;
    forceRefresh?: boolean;
  }) => {
    telemetryRequestRef.current?.controller.abort();
    const controller = new AbortController();
    const locationId = params.locationId || selectedLocation.id;
    telemetryRequestRef.current = { controller, locationId };
    setIsLoading(true);
    const chosenScale = params.scale || activeScale;

    try {
      const queryParams = new URLSearchParams();
      if (params.lat !== undefined) queryParams.set('lat', String(params.lat));
      if (params.lng !== undefined) queryParams.set('lng', String(params.lng));
      if (params.city) queryParams.set('city', params.city);
      if (params.demoKey) queryParams.set('demoKey', params.demoKey);
      queryParams.set('scale', chosenScale);
      if (params.forceRefresh) queryParams.set('refresh', 'true');

      const res = await fetch(`/api/air-quality?${queryParams.toString()}`, { signal: controller.signal });
      if (telemetryRequestRef.current?.locationId !== locationId) return;
      if (res.ok) {
        const json = await res.json();
        if (json.data) setAirQuality(json.data);
      } else if (params.demoKey && DEMO_CITIES[params.demoKey]) {
        setAirQuality(DEMO_CITIES[params.demoKey]);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (telemetryRequestRef.current?.locationId !== locationId) return;
      if (params.demoKey && DEMO_CITIES[params.demoKey]) {
        setAirQuality(DEMO_CITIES[params.demoKey]);
      }
    } finally {
      if (telemetryRequestRef.current?.locationId === locationId) setIsLoading(false);
    }
  };

  loadTelemetryRef.current = loadTelemetry;

  const handleSelectScenario = (scenarioKey: string) => {
    setActiveScenario(scenarioKey);
    if (scenarioKey === 'live') {
      loadTelemetry({
        lat: airQuality.coordinates.lat || 28.6139,
        lng: airQuality.coordinates.lng || 77.2090,
        city: airQuality.locationName.replace(' (Demonstration Calibration)', ''),
        locationId: selectedLocation.id,
        forceRefresh: true,
      });
    } else {
      loadTelemetry({ demoKey: scenarioKey });
    }
  };

  const handleLocationSelect = (loc: LocationSearchResult) => {
    setActiveScenario('live');
    setSelectedLocation(loc);
    setSelectedCoordinates({ lat: loc.lat, lng: loc.lng });
    loadTelemetry({
      lat: loc.lat,
      lng: loc.lng,
      city: loc.state ? `${loc.city || loc.name}, ${loc.state}, ${loc.country}` : `${loc.name}, ${loc.country}`,
      locationId: loc.id,
      forceRefresh: true,
    });
  };

  const handleScaleChange = (newScale: AQIScaleId) => {
    setActiveScale(newScale);
    if (activeScenario !== 'live') {
      loadTelemetry({ demoKey: activeScenario, scale: newScale });
    } else {
      loadTelemetry({
        lat: airQuality.coordinates.lat,
        lng: airQuality.coordinates.lng,
        city: airQuality.locationName,
        locationId: selectedLocation.id,
        scale: newScale,
      });
    }
  };

  const handleAskAIWithPrompt = (question: string) => {
    setAssistantPrompt(question);
    setActiveTab('assistant');
  };

  const handleCitySync = React.useCallback(
    (payload: {
      city: string;
      state: string;
      latitude: number;
      longitude: number;
      station: CpcbStationObservation | null;
    }) => {
      const syncKey = `${payload.city}:${payload.station?.stationId ?? 'none'}`;
      if (lastSyncedStationKeyRef.current === syncKey) return;
      lastSyncedStationKeyRef.current = syncKey;

      const locId = `cpcb-${payload.city.toLowerCase().replace(/\s+/g, '-')}`;
      setSelectedStationContext(payload.station);
      setActiveScenario('live');
      setSelectedCoordinates({ lat: payload.latitude, lng: payload.longitude });
      setSelectedLocation({
        id: locId,
        name: payload.city,
        city: payload.city,
        state: payload.state,
        region: payload.state,
        country: 'India',
        countryCode: 'IN',
        lat: payload.latitude,
        lng: payload.longitude,
      });
      loadTelemetryRef.current({
        lat: payload.latitude,
        lng: payload.longitude,
        city: `${payload.city}, ${payload.state}, India`,
        locationId: locId,
      });
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        params.set('city', payload.city);
        window.history.replaceState(null, '', `/?${params.toString()}`);
      }
    },
    []
  );

  const navigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('tab', tab);
      window.history.replaceState(null, '', `/?${params.toString()}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-[#F0EFE6] selection:bg-[#477B60]/40 flex flex-col font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[#477B60] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Navigation
        activeTab={activeTab}
        onTabChange={navigate}
        currentLocationName={airQuality.locationName}
        onLocationSelect={handleLocationSelect}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-24 md:pb-12 outline-none">
        <ErrorBoundary>
          {activeTab === 'overview' && (
            <LandingSection
              onExploreDashboard={() => navigate('air-quality')}
              onSelectScenario={handleSelectScenario}
              onNavigateTab={(tab) => navigate(tab)}
              currentAqi={airQuality.aqi}
              currentLocationName={airQuality.locationName}
              currentCoordinates={selectedCoordinates}
              currentLocation={selectedLocation}
            />
          )}

          {activeTab === 'air-quality' && (
            <IndiaCityIntelligenceSection
              onStationSelect={setSelectedStationContext}
              onCitySync={handleCitySync}
              weather={airQuality.weather}
              selectedCityHint={initialCityHint || selectedLocation.city}
              onAskAIWithPrompt={handleAskAIWithPrompt}
            />
          )}

          {activeTab === 'solutions' && (
            <SolutionsSection
              airQuality={airQuality}
              stationContext={selectedStationContext}
              commuteInsight={commuteInsight}
              onAskAIWithPrompt={handleAskAIWithPrompt}
              onNavigateTab={(tab) => navigate(tab)}
            />
          )}

          {activeTab === 'assistant' && (
            <AssistantSection
              airQuality={airQuality}
              stationContext={selectedStationContext}
              initialPrompt={assistantPrompt}
              onClearInitialPrompt={() => setAssistantPrompt(undefined)}
            />
          )}

          {activeTab === 'action-plan' && (
            <ActionPlanSection
              airQuality={airQuality}
              stationContext={selectedStationContext}
              onAskAIWithPrompt={handleAskAIWithPrompt}
            />
          )}

          {activeTab === 'indoor' && (
            <IndoorQualitySection
              airQuality={airQuality}
              stationContext={selectedStationContext}
              onAskAIWithPrompt={handleAskAIWithPrompt}
            />
          )}

          {activeTab === 'impact' && (
            <ImpactSection
              onAskAIWithPrompt={handleAskAIWithPrompt}
              onSimulationChange={setCommuteInsight}
            />
          )}

          {activeTab === 'community' && (
            <CommunitySection onAskAIWithPrompt={handleAskAIWithPrompt} />
          )}

          {activeTab === 'profile' && <ProfileSection />}
        </ErrorBoundary>
      </main>

      <footer className="border-t border-[#F0EFE6]/10 bg-[#080D12]/95 py-6 px-4 sm:px-8 text-xs text-[#9BAF9C]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" showSubtitle={false} />
            <span className="text-[#F0EFE6]/20">|</span>
            <span className="font-serif font-semibold text-[#F0EFE6]">BreatheWise • Earth Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#9BAF9C]">
            <span>CPCB / data.gov.in Ground Data</span>
            <span>•</span>
            <span>WHO 2021 Air Quality Guidelines</span>
            <span>•</span>
            <span>Zero Data Fabrication</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
