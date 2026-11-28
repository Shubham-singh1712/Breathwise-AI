'use client';

import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import {
  Activity,
  Bot,
  CalendarCheck2,
  Home,
  Leaf,
  Users,
  UserCheck,
  MapPin,
  Search,
  X,
  Crosshair,
  AlertCircle,
  Loader2,
  Menu,
  ChevronDown,
  Sparkles,
  Info,
  Cpu
} from 'lucide-react';
import { PRESET_URBAN_LOCATIONS, LocationSearchResult } from '@/lib/services/geocodingService';
import { useProfile } from './profile/ProfileContext';

export type ActiveTab =
  | 'overview'
  | 'air-quality'
  | 'solutions'
  | 'assistant'
  | 'action-plan'
  | 'indoor'
  | 'impact'
  | 'community'
  | 'profile';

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
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [showDiscoverDropdown, setShowDiscoverDropdown] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showTechModal, setShowTechModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>(PRESET_URBAN_LOCATIONS);
  const [isSearching, setIsSearching] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const lastFocusedRef = React.useRef<HTMLElement | null>(null);
  const prevOverlayOpenRef = React.useRef(false);

  const anyOverlayOpen = showLocationModal || showAboutModal || showTechModal || showMobileDrawer;

  React.useEffect(() => {
    if (anyOverlayOpen && !prevOverlayOpenRef.current) {
      lastFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!anyOverlayOpen && prevOverlayOpenRef.current) {
      lastFocusedRef.current?.focus?.();
      lastFocusedRef.current = null;
    }
    prevOverlayOpenRef.current = anyOverlayOpen;
  }, [anyOverlayOpen]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDiscoverDropdown(false);
        setShowAboutModal(false);
        setShowTechModal(false);
        setShowLocationModal(false);
        setShowMobileDrawer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
    updateProfile({
      locationName: loc.name,
      coordinates: { lat: loc.lat, lng: loc.lng },
    });
    setShowLocationModal(false);
    setGeoError(null);
  };

  const handleRequestBrowserGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLoading(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          const detectedLoc: LocationSearchResult = {
            id: `geo-${Date.now()}`,
            name: 'Current Device Location',
            city: 'Current Device Location',
            country: 'Local',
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
            setGeoError('Location permission denied. Please choose your city manually below.');
            break;
          case error.POSITION_UNAVAILABLE:
            setGeoError('Location info unavailable from device.');
            break;
          case error.TIMEOUT:
            setGeoError('Location request timed out. Please try again.');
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
      {/* =========================================================================
          TOP NAVIGATION BAR (Editorial BreatheWise Earth Intelligence Header)
          ========================================================================= */}
      <header className="sticky top-0 z-50 w-full bg-[#080D12]/90 backdrop-blur-2xl border-b border-[#F0EFE6]/10 px-4 sm:px-6 py-2.5 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

          {/* LEFT: BreatheWise Brand Logo */}
          <button
            type="button"
            aria-label="BreatheWise home"
            onClick={() => onTabChange('overview')}
            className="flex items-center shrink-0 focus:outline-none min-h-[36px]"
          >
            <BrandLogo size="sm" showSubtitle={false} />
          </button>

          {/* CENTER: Primary Navigation Tabs */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1 rounded-full border border-[#F0EFE6]/10 bg-[#0B1420]/80 p-1 text-xs font-medium">
            <a
              role="button"
              href="/?tab=overview"
              aria-current={activeTab === 'overview' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('overview');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'overview'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              Earth Overview
            </a>

            <a
              role="button"
              href="/?tab=air-quality"
              aria-current={activeTab === 'air-quality' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('air-quality');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'air-quality'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              Air Quality Intelligence
            </a>

            <a
              role="button"
              href="/?tab=solutions"
              aria-current={activeTab === 'solutions' || activeTab === 'action-plan' || activeTab === 'indoor' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('solutions');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'solutions' || activeTab === 'action-plan' || activeTab === 'indoor'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              Solutions
            </a>

            <a
              role="button"
              href="/?tab=assistant"
              aria-current={activeTab === 'assistant' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('assistant');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'assistant'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              AI Assistant
            </a>

            <a
              role="button"
              href="/?tab=impact"
              aria-current={activeTab === 'impact' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('impact');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'impact'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              Impact
            </a>

            <a
              role="button"
              href="/?tab=community"
              aria-current={activeTab === 'community' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onTabChange('community');
              }}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full transition-colors ${activeTab === 'community'
                ? 'bg-[#10231D] text-[#F0EFE6] font-semibold border border-[#477B60]/40'
                : 'text-[#9BAF9C] hover:text-[#F0EFE6]'
                }`}
            >
              Community
            </a>
          </nav>

          {/* RIGHT: Location, Docs Dropdown & Profile */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0 text-xs font-medium">
            <div className="relative">
              <button
                type="button"
                aria-label="Methodology and instrumentation menu"
                aria-expanded={showDiscoverDropdown}
                aria-haspopup="menu"
                onClick={() => setShowDiscoverDropdown((prev) => !prev)}
                className="flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-full border border-[#F0EFE6]/10 bg-[#0B1420]/80 text-[#9BAF9C] hover:text-[#F0EFE6] transition-colors"
                title="Methodology & Instrumentation"
              >
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <ChevronDown className="w-3 h-3" aria-hidden="true" />
              </button>
              {showDiscoverDropdown && (
                <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-[#F0EFE6]/10 bg-[#0B1420] p-1.5 shadow-2xl z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDiscoverDropdown(false);
                      setShowAboutModal(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#9BAF9C] hover:bg-[#10231D] hover:text-[#F0EFE6] transition"
                  >
                    Methodology
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDiscoverDropdown(false);
                      setShowTechModal(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#9BAF9C] hover:bg-[#10231D] hover:text-[#F0EFE6] transition"
                  >
                    Instrumentation
                  </button>
                </div>
              )}
            </div>

            {/* Active Station & Location Switcher */}
            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#10231D]/80 hover:bg-[#16352b] border border-[#477B60]/30 text-xs text-[#F0EFE6] transition-all shadow-md"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="max-w-[130px] truncate font-serif font-bold">{currentLocationName}</span>
            </button>

            {/* User Profile Avatar Pill */}
            <button
              type="button"
              aria-label="User settings and health profile"
              onClick={() => onTabChange('profile')}
              className={`p-2 min-h-[36px] min-w-[36px] rounded-full border transition-all flex items-center justify-center ${activeTab === 'profile'
                ? 'bg-[#10231D] text-[#F0EFE6] border-[#477B60] shadow-md shadow-[#10231D]/40'
                : 'bg-[#0B1420]/80 hover:bg-[#122033] text-[#9BAF9C] border-[#F0EFE6]/10'
                }`}
              title="User Settings & Health Profile"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* MOBILE HAMBURGER MENU BUTTON */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              aria-label={`Change location, current: ${currentLocationName}`}
              onClick={() => setShowLocationModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-[#10231D] border border-[#477B60]/30 text-xs text-[#F0EFE6]"
            >
              <MapPin className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              <span className="max-w-[100px] truncate font-serif">{currentLocationName}</span>
            </button>

            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={showMobileDrawer}
              onClick={() => setShowMobileDrawer(true)}
              className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0B1420] border border-[#F0EFE6]/10 text-[#9BAF9C] hover:text-[#F0EFE6]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {showMobileDrawer && (
        <div role="dialog" aria-modal="true" aria-label="Mobile navigation menu" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-end animate-in fade-in duration-200">
          <div className="w-4/5 max-w-sm h-full bg-[#0a0f26] border-l border-white/10 p-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setShowMobileDrawer(false)}
                  className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <button
                  onClick={() => { onTabChange('overview'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'overview' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>3D Globe Air Quality</span>
                </button>

                <button
                  onClick={() => { onTabChange('air-quality'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'air-quality' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Activity className="w-4 h-4" />
                  <span>Air Quality Intelligence</span>
                </button>

                <button
                  onClick={() => { onTabChange('solutions'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'solutions' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Leaf className="w-4 h-4 text-emerald-400" />
                  <span>Solutions</span>
                </button>

                <button
                  onClick={() => { onTabChange('assistant'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'assistant' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Bot className="w-4 h-4 text-cyan-400" />
                  <span>AI Smog Assistant</span>
                </button>

                <button
                  onClick={() => { onTabChange('action-plan'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'action-plan' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <CalendarCheck2 className="w-4 h-4 text-amber-400" />
                  <span>Daily Action Plan</span>
                </button>

                <button
                  onClick={() => { onTabChange('indoor'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'indoor' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Home className="w-4 h-4 text-blue-400" />
                  <span>Indoor Micro-Ventilation</span>
                </button>

                <button
                  onClick={() => { onTabChange('impact'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'impact' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Leaf className="w-4 h-4 text-emerald-400" />
                  <span>My Avoided Emissions</span>
                </button>

                <button
                  onClick={() => { onTabChange('community'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'community' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <Users className="w-4 h-4 text-purple-400" />
                  <span>Community Intelligence</span>
                </button>

                <button
                  onClick={() => { onTabChange('profile'); setShowMobileDrawer(false); }}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl ${activeTab === 'profile' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Health Profile & Settings</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-xs text-slate-400">
              AirIndx Global Atmospheric Platform
            </div>
          </div>
        </div>
      )}

      {/* LOCATION SEARCH MODAL */}
      {showLocationModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#0b122c] border border-blue-500/30 p-6 shadow-2xl space-y-4 text-white animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-400" aria-hidden="true" />
                <h3 id="location-modal-title" className="font-bold text-base font-sans">Select Atmospheric Station</h3>
              </div>
              <button
                type="button"
                aria-label="Close station search dialog"
                onClick={() => setShowLocationModal(false)}
                className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search city, district, or region..."
                value={searchQuery}
                onChange={(e) => void handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#121c40] border border-white/10 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 text-blue-400 absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin" />
              )}
            </div>

            <button
              onClick={handleRequestBrowserGeolocation}
              disabled={geoLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-500/40 text-blue-300 text-xs font-semibold transition"
            >
              {geoLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
              <span>Detect My Local Coordinates Automatically</span>
            </button>

            {geoError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{geoError}</span>
              </div>
            )}

            <div className="space-y-1 max-h-60 overflow-y-auto">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2 py-1">
                Global Metropolises & Calibration Hotspots
              </div>
              {searchResults.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => handleSelectLocation(loc)}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-white/5 text-left text-xs transition border border-transparent hover:border-white/10"
                >
                  <div>
                    <span className="font-semibold text-white block">{loc.name}</span>
                    <span className="text-[11px] text-slate-400">{loc.country}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    {loc.lat.toFixed(2)}, {loc.lng.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABOUT MODAL */}
      {showAboutModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#0b122c] border border-blue-500/30 p-6 shadow-2xl space-y-4 text-white animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-400" aria-hidden="true" />
                <h3 id="about-modal-title" className="font-bold text-base">About AirIndx Platform</h3>
              </div>
              <button
                type="button"
                aria-label="Close methodology dialog"
                onClick={() => setShowAboutModal(false)}
                className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              AirIndx is an advanced environmental technology and atmospheric intelligence platform designed to protect individuals and families from severe winter smog episodes and industrial aerosols.
            </p>
            <div className="space-y-1 text-xs text-slate-300">
              <div>• <strong>Zero Data Fabrication:</strong> Real-time physical measurements from verified meteorological satellites and CPCB/EPA telemetry networks.</div>
              <div>• <strong>Multi-Scale Support:</strong> Indian CPCB NAQI, US EPA AQI, and European EAQI classification engines.</div>
              <div>• <strong>Deterministic Impact:</strong> Emission offset calculations using UK DEFRA and US EPA 2024 reference factors.</div>
            </div>
            <button
              onClick={() => setShowAboutModal(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* TECHNOLOGY MODAL */}
      {showTechModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tech-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#0b122c] border border-blue-500/30 p-6 shadow-2xl space-y-4 text-white animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" aria-hidden="true" />
                <h3 id="tech-modal-title" className="font-bold text-base">Atmospheric Technology Stack</h3>
              </div>
              <button
                type="button"
                aria-label="Close instrumentation dialog"
                onClick={() => setShowTechModal(false)}
                className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Our platform utilizes high-resolution 3D orthographic projection models, combining solar convective boundary layer physics with nocturnal temperature inversion monitoring.
            </p>
            <div className="p-3 rounded-2xl bg-[#121c40] border border-white/10 text-xs font-mono text-slate-300 space-y-1">
              <div>Data Feeds: Open-Meteo Air Quality API</div>
              <div>Atmospheric Physics: Thermal Inversion Engine</div>
              <div>AI Inference: Real-Time Harm-Reduction Engine</div>
            </div>
            <button
              onClick={() => setShowTechModal(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
