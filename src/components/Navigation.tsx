'use client';

import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { 
  LayoutDashboard, 
  UserCheck, 
  Bot, 
  CalendarCheck2, 
  Home, 
  MapPin, 
  Search, 
  X,
  Compass,
  Crosshair,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { PRESET_URBAN_LOCATIONS, LocationSearchResult } from '@/lib/services/geocodingService';
import { useProfile } from './profile/ProfileContext';

export type ActiveTab = 'dashboard' | 'profile' | 'assistant' | 'action-plan' | 'indoor';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  currentLocationName: string;
  onLocationSelect: (loc: LocationSearchResult) => void;
}

export function Navigation({
  activeTab,
  onTabChange,
  currentLocationName,
  onLocationSelect,
}: NavigationProps) {
  const { updateProfile } = useProfile();
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>(PRESET_URBAN_LOCATIONS);
  const [isSearching, setIsSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const navItems = [
    { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile' as ActiveTab, label: 'My Profile', icon: UserCheck },
    { id: 'assistant' as ActiveTab, label: 'AI Assistant', icon: Bot, highlight: true },
    { id: 'action-plan' as ActiveTab, label: 'Daily Action Plan', icon: CalendarCheck2 },
    { id: 'indoor' as ActiveTab, label: 'Indoor Air Quality', icon: Home },
  ];

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setGeoError(null);
    if (!query.trim() || query.length < 2) {
      setSearchResults(PRESET_URBAN_LOCATIONS);
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch(`/api/locations?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.results || PRESET_URBAN_LOCATIONS);
      }
    } catch {
      // ignore
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = (loc: LocationSearchResult) => {
    onLocationSelect(loc);
    // Persist in user profile
    updateProfile({
      locationName: loc.name,
      coordinates: { lat: loc.lat, lng: loc.lng },
    });
    setShowLocationModal(false);
    setGeoError(null);
  };

  // Browser Geolocation triggered ONLY after explicit user click!
  const handleRequestBrowserGeolocation = () => {
    setGeoError(null);

    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not supported by your current browser.');
      return;
    }

    setGeoLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          // Resolve city name via backend or coordinates
          const detectedLoc: LocationSearchResult = {
            id: `geo-current-${Date.now()}`,
            name: `My Local Area (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)`,
            country: 'Resolved via GPS',
            lat: Math.round(lat * 10000) / 10000,
            lng: Math.round(lng * 10000) / 10000,
          };

          handleSelectLocation(detectedLoc);
        } catch {
          setGeoError('Failed to resolve atmospheric telemetry for your coordinates.');
        } finally {
          setGeoLoading(false);
        }
      },
      (error) => {
        setGeoLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setGeoError('Location permission was denied. You can select your city or locality manually from the search bar below.');
            break;
          case error.POSITION_UNAVAILABLE:
            setGeoError('Location information is currently unavailable from your device.');
            break;
          case error.TIMEOUT:
            setGeoError('Location request timed out. Please retry or choose from the list.');
            break;
          default:
            setGeoError('An unknown error occurred while retrieving location.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <button
              onClick={() => onTabChange('dashboard')}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg p-1"
            >
              <BrandLogo size="md" />
            </button>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden md:flex items-center space-x-1" role="tablist" aria-label="Main Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg transition-all ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-900'
                    } ${item.highlight && !isActive ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                    <span>{item.label}</span>
                    {item.highlight && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Location Selector Button */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500/50 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-all shadow-sm"
                title="Change location"
              >
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="max-w-[130px] sm:max-w-[180px] truncate">{currentLocationName}</span>
                <span className="hidden sm:inline text-xs text-zinc-400 dark:text-zinc-500">▼</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav aria-label="Mobile Navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-medium transition ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50/80 dark:bg-emerald-950/40'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                <span className="truncate w-full text-center">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Location Search Modal */}
      {showLocationModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 id="location-dialog-title" className="font-semibold text-zinc-900 dark:text-zinc-100 text-base">
                  Select Atmospheric Telemetry Location
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowLocationModal(false);
                  setGeoError(null);
                }}
                className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Explicit Browser Geolocation Trigger */}
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Crosshair className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="text-xs">
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">Use Device GPS Coordinates</div>
                    <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                      Only queried on explicit click. Never tracked in background.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRequestBrowserGeolocation}
                  disabled={geoLoading}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition disabled:opacity-50 shrink-0 flex items-center gap-1.5"
                >
                  {geoLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Detecting...</span>
                    </>
                  ) : (
                    <span>Use GPS</span>
                  )}
                </button>
              </div>

              {geoError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{geoError}</span>
                </div>
              )}

              {/* Search input */}
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search city, district, or locality (e.g. Anand Vihar, Delhi)..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  autoFocus
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  {searchQuery ? 'Search Results' : 'Major Winter Smog Hotspots & Baselines'}
                </p>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {searchResults.map((loc) => (
                    <button
                      key={loc.id}
                      onClick={() => handleSelectLocation(loc)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition group"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div>
                          <span className="font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                            {loc.name}
                          </span>
                          <span className="text-xs text-zinc-500 dark:text-zinc-400 ml-1.5">
                            {loc.region ? `${loc.region}, ` : ''}{loc.country}
                          </span>
                        </div>
                      </div>
                      {loc.isSmogHotspot && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                          Smog Hotspot
                        </span>
                      )}
                    </button>
                  ))}
                  {searchResults.length === 0 && !isSearching && (
                    <p className="text-sm text-zinc-500 text-center py-4">No matching locations found. Check spelling or try a larger city.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-800/60 p-3 px-4 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800">
              <span>Geocoding via Open-Meteo & verified geographic coordinate registry</span>
              <button
                onClick={() => {
                  setShowLocationModal(false);
                  setGeoError(null);
                }}
                className="text-xs font-medium text-emerald-600 hover:underline"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
