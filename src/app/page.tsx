'use client';

import React, { useState, useEffect } from 'react';
import { AirQualityData } from '@/lib/types';
import { DEMO_CITIES } from '@/lib/mock-data';
import { Navigation, ActiveTab } from '@/components/Navigation';
import { StatusBanner } from '@/components/common/StatusBanner';
import { DashboardSection } from '@/components/dashboard/DashboardSection';
import { ProfileSection } from '@/components/profile/ProfileSection';
import { AssistantSection } from '@/components/assistant/AssistantSection';
import { ActionPlanSection } from '@/components/action-plan/ActionPlanSection';
import { IndoorQualitySection } from '@/components/indoor/IndoorQualitySection';
import { LocationSearchResult } from '@/lib/services/geocodingService';
import { BrandLogo } from '@/components/BrandLogo';
import { AQIScaleId } from '@/lib/aqi-classification';
import { useProfile } from '@/components/profile/ProfileContext';

export default function HomePage() {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [activeScale, setActiveScale] = useState<AQIScaleId>('in_cpcb');
  const [airQuality, setAirQuality] = useState<AirQualityData>(DEMO_CITIES['delhi-winter-smog']);
  const [activeScenario, setActiveScenario] = useState<string>('delhi-winter-smog');
  const [isLoading, setIsLoading] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | undefined>(undefined);

  // Sync profile preferred scale if available
  useEffect(() => {
    if (profile?.preferredAqiScale) {
      setActiveScale(profile.preferredAqiScale);
    }
  }, [profile?.preferredAqiScale]);

  // Load telemetry data from API
  const loadTelemetry = async (params: {
    lat?: number;
    lng?: number;
    city?: string;
    demoKey?: string;
    scale?: AQIScaleId;
    forceRefresh?: boolean;
  }) => {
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

      const res = await fetch(`/api/air-quality?${queryParams.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setAirQuality(json.data);
        }
      } else {
        // Fallback to local demo city
        if (params.demoKey && DEMO_CITIES[params.demoKey]) {
          setAirQuality(DEMO_CITIES[params.demoKey]);
        }
      }
    } catch {
      if (params.demoKey && DEMO_CITIES[params.demoKey]) {
        setAirQuality(DEMO_CITIES[params.demoKey]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectScenario = (scenarioKey: string) => {
    setActiveScenario(scenarioKey);
    if (scenarioKey === 'live') {
      // Fetch live sensor data for current coordinates or default capital
      loadTelemetry({
        lat: airQuality.coordinates.lat || 28.6139,
        lng: airQuality.coordinates.lng || 77.2090,
        city: airQuality.locationName.replace(' (Demonstration Calibration)', ''),
        forceRefresh: true,
      });
    } else {
      loadTelemetry({ demoKey: scenarioKey });
    }
  };

  const handleLocationSelect = (loc: LocationSearchResult) => {
    setActiveScenario('live');
    loadTelemetry({
      lat: loc.lat,
      lng: loc.lng,
      city: `${loc.name}, ${loc.country}`,
      forceRefresh: true,
    });
  };

  const handleScaleChange = (newScale: AQIScaleId) => {
    setActiveScale(newScale);
    if (activeScenario !== 'live') {
      // Re-classify current scenario under requested scale
      loadTelemetry({ demoKey: activeScenario, scale: newScale });
    } else {
      loadTelemetry({
        lat: airQuality.coordinates.lat,
        lng: airQuality.coordinates.lng,
        city: airQuality.locationName,
        scale: newScale,
      });
    }
  };

  const handleAskAIWithPrompt = (question: string) => {
    setAssistantPrompt(question);
    setActiveTab('assistant');
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Top Provenance & Scenario Switcher Bar */}
      <StatusBanner
        dataSource={airQuality.dataSource}
        onSelectScenario={handleSelectScenario}
        activeScenario={activeScenario}
      />

      {/* Main Responsive Header Navigation */}
      <Navigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        currentLocationName={airQuality.locationName}
        onLocationSelect={handleLocationSelect}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'dashboard' && (
          <DashboardSection
            airQuality={airQuality}
            isLoading={isLoading}
            activeScale={activeScale}
            onScaleChange={handleScaleChange}
            onRefresh={() => {
              if (activeScenario === 'live') {
                handleSelectScenario('live');
              } else {
                handleSelectScenario(activeScenario);
              }
            }}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onAskAIWithPrompt={handleAskAIWithPrompt}
          />
        )}

        {activeTab === 'profile' && <ProfileSection />}

        {activeTab === 'assistant' && (
          <AssistantSection
            airQuality={airQuality}
            initialPrompt={assistantPrompt}
            onClearInitialPrompt={() => setAssistantPrompt(undefined)}
          />
        )}

        {activeTab === 'action-plan' && (
          <ActionPlanSection
            airQuality={airQuality}
            onAskAIWithPrompt={handleAskAIWithPrompt}
          />
        )}

        {activeTab === 'indoor' && (
          <IndoorQualitySection
            airQuality={airQuality}
            onAskAIWithPrompt={handleAskAIWithPrompt}
          />
        )}
      </main>

      {/* Environmental Technology Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/60 py-6 px-4 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" showSubtitle={false} />
            <span className="text-zinc-400">|</span>
            <span>AeroShield • Real-Time Environmental Telemetry</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>Indian CPCB NAQI & WHO AQG 2021 Support</span>
            <span>•</span>
            <span>Open-Meteo Integration</span>
            <span>•</span>
            <span>Zero Data Fabrication</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
