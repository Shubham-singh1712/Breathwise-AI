'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Thermometer,
  Droplets,
  Wind,
  ExternalLink,
  Plus,
  Minus,
  Sparkles
} from 'lucide-react';

export interface GlobeCity {
  id: string;
  name: string;
  country: string;
  flag: string;
  lat: number;
  lng: number;
  aqi: number;
  severity: string;
  tempC: number;
  humidity: number;
  windSpeed: number;
  demoKey?: string;
  pinBadgeColor?: 'yellow' | 'red' | 'gray';
  xPercent: number; // 0-100 on sphere projection
  yPercent: number; // 0-100 on sphere projection
}

// Exactly positioned pins matching the reference image layout
export const REFERENCE_PINS: GlobeCity[] = [
  {
    id: 'jakarta',
    name: 'Jakarta',
    country: 'Indonesia',
    flag: '🇮🇩',
    lat: -6.2088,
    lng: 106.8456,
    aqi: 78,
    severity: 'Unhealthy for sensitive people',
    tempC: 34,
    humidity: 59,
    windSpeed: 13.2,
    pinBadgeColor: 'yellow',
    xPercent: 88,
    yPercent: 58,
  },
  {
    id: 'middle-east',
    name: 'Riyadh / Dubai',
    country: 'Middle East',
    flag: '🇦🇪',
    lat: 25.2048,
    lng: 55.2708,
    aqi: 174,
    severity: 'Unhealthy',
    tempC: 38,
    humidity: 35,
    windSpeed: 14.5,
    pinBadgeColor: 'red',
    xPercent: 78,
    yPercent: 37,
  },
  {
    id: 'europe',
    name: 'Munich / Berlin',
    country: 'Germany',
    flag: '🇩🇪',
    lat: 52.5200,
    lng: 13.4050,
    aqi: 155,
    severity: 'Unhealthy for sensitive people',
    tempC: 18,
    humidity: 62,
    windSpeed: 11.0,
    pinBadgeColor: 'gray',
    xPercent: 66,
    yPercent: 30,
  },
  {
    id: 'central-asia',
    name: 'Tashkent',
    country: 'Uzbekistan',
    flag: '🇺🇿',
    lat: 41.2995,
    lng: 69.2401,
    aqi: 112,
    severity: 'Moderate',
    tempC: 22,
    humidity: 45,
    windSpeed: 8.5,
    pinBadgeColor: 'gray',
    xPercent: 90,
    yPercent: 41,
  },
  {
    id: 'west-africa',
    name: 'Abuja / Lagos',
    country: 'Nigeria',
    flag: '🇳🇬',
    lat: 9.0765,
    lng: 7.3986,
    aqi: 132,
    severity: 'Unhealthy for sensitive people',
    tempC: 31,
    humidity: 76,
    windSpeed: 9.8,
    pinBadgeColor: 'gray',
    xPercent: 64,
    yPercent: 46,
  },
  {
    id: 'south-africa',
    name: 'Johannesburg',
    country: 'South Africa',
    flag: '🇿🇦',
    lat: -26.2041,
    lng: 28.0473,
    aqi: 90,
    severity: 'Moderate',
    tempC: 21,
    humidity: 50,
    windSpeed: 12.0,
    pinBadgeColor: 'gray',
    xPercent: 72,
    yPercent: 69,
  },
  {
    id: 'atlantic',
    name: 'Atlantic Basin',
    country: 'Maritime Station',
    flag: '🌊',
    lat: 10.0,
    lng: -30.0,
    aqi: 78,
    severity: 'Good Baseline',
    tempC: 25,
    humidity: 80,
    windSpeed: 18.0,
    pinBadgeColor: 'gray',
    xPercent: 48,
    yPercent: 57,
  },
  {
    id: 'north-atlantic',
    name: 'Azores Telemetry',
    country: 'Portugal',
    flag: '🇵🇹',
    lat: 38.0,
    lng: -25.0,
    aqi: 90,
    severity: 'Good',
    tempC: 20,
    humidity: 75,
    windSpeed: 16.5,
    pinBadgeColor: 'gray',
    xPercent: 57,
    yPercent: 30,
  },
  {
    id: 'delhi-smog',
    name: 'New Delhi',
    country: 'India',
    flag: '🇮🇳',
    lat: 28.6139,
    lng: 77.2090,
    aqi: 382,
    severity: 'Severe / Winter Inversion Smog',
    tempC: 17,
    humidity: 88,
    windSpeed: 4.1,
    demoKey: 'delhi-winter-smog',
    pinBadgeColor: 'red',
    xPercent: 82,
    yPercent: 43,
  },
];

export const GLOBAL_HOTSPOT_CITIES = REFERENCE_PINS;

interface InteractiveGlobeProps {
  currentLocationName: string;
  currentAqi: number;
  currentCoordinates: { lat: number; lng: number };
  onSelectCity?: (city: GlobeCity) => void;
  onExploreDetails?: () => void;
  stations?: import('@/lib/data/verifiedStations').CpcbStation[];
}

import dynamic from 'next/dynamic';
import type { CpcbStation } from '@/lib/data/verifiedStations';

const DynamicCinematicEarthNightGlobe = dynamic(
  () => import('./CinematicEarthNightGlobe').then((m) => m.CinematicEarthNightGlobe),
  {
    ssr: false,
    loading: () => (
      <div className="relative w-full max-w-[360px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[620px] aspect-square mx-auto flex items-center justify-center select-none">
        <div
          className="relative w-[88%] h-[88%] rounded-full overflow-hidden shadow-2xl flex items-center justify-center animate-pulse"
          style={{
            background: 'radial-gradient(circle at 40% 35%, #10231D 0%, #0B1420 45%, #080D12 100%)',
            boxShadow: '0 0 50px rgba(0, 0, 0, 0.9)',
          }}
        >
          <div className="text-center space-y-2 p-4">
            <Sparkles className="w-5 h-5 text-[#9BAF9C] mx-auto animate-spin" />
            <div className="text-xs font-serif text-[#F0EFE6] tracking-wide">
              Rendering Cinematic Earth at Night...
            </div>
            <div className="text-[10px] font-mono text-[#9BAF9C]">
              CPCB Ground Telemetry Alignment
            </div>
          </div>
        </div>
      </div>
    ),
  }
);

export function InteractiveGlobe(props: InteractiveGlobeProps) {
  const [shouldMountWebGL, setShouldMountWebGL] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const mount = () => {
      if (!cancelled) setShouldMountWebGL(true);
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(mount, { timeout: 180 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(mount, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Transform CpcbStation to GlobeCity for callback compatibility
  const handleStationSelect = (station: CpcbStation) => {
    props.onSelectCity?.({
      id: station.id,
      name: station.stationName,
      country: station.country,
      flag: station.flag,
      lat: station.lat,
      lng: station.lng,
      aqi: station.cpcbAqi,
      severity: station.cpcbCategory,
      tempC: station.tempC,
      humidity: station.humidity,
      windSpeed: station.windSpeed,
      demoKey: station.demoKey,
      xPercent: 50,
      yPercent: 50,
    });
  };

  if (!shouldMountWebGL) {
    return (
      <div className="relative w-full max-w-[360px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[620px] aspect-square mx-auto flex items-center justify-center select-none">
        <div
          className="relative w-[88%] h-[88%] rounded-full overflow-hidden shadow-2xl flex items-center justify-center"
          style={{
            background: 'radial-gradient(circle at 40% 35%, #10231D 0%, #0B1420 45%, #080D12 100%)',
            boxShadow: '0 0 50px rgba(0, 0, 0, 0.9)',
          }}
        >
          <div className="text-center space-y-2 p-4">
            <Sparkles className="w-5 h-5 text-[#9BAF9C] mx-auto" aria-hidden="true" />
            <div className="text-xs font-serif text-[#F0EFE6] tracking-wide">
              Rendering Cinematic Earth at Night...
            </div>
            <div className="text-[10px] font-mono text-[#9BAF9C]">
              CPCB Ground Telemetry Alignment
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <DynamicCinematicEarthNightGlobe {...props} onSelectStation={handleStationSelect} />;
}
