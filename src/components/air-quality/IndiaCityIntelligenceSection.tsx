'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { CpcbStationObservation } from '@/lib/types-cpcb';
import { RefreshCw, Search, MapPin, Layers, AlertTriangle, Building2, ArrowUpDown } from 'lucide-react';

interface CityRow {
  city: string;
  state: string;
  available: boolean;
  representativeStation: CpcbStationObservation | null;
  stationCount: number;
  allStations: CpcbStationObservation[];
  unavailableReason?: string;
}

import { WeatherData } from '@/lib/types';
import { IndiaCityCardsStrip } from './IndiaCityCardsStrip';
import { IndiaCityDetailPanel } from './IndiaCityDetailPanel';

interface IndiaCityIntelligenceProps {
  onStationSelect?: (station: CpcbStationObservation | null) => void;
  onCitySync?: (payload: {
    city: string;
    state: string;
    latitude: number;
    longitude: number;
    station: CpcbStationObservation | null;
  }) => void;
  weather?: WeatherData;
  selectedCityHint?: string;
  onAskAIWithPrompt?: (prompt: string) => void;
}

type SortMode = 'highest' | 'lowest' | 'city' | 'state' | 'freshness';

export function IndiaCityIntelligenceSection({
  onStationSelect,
  onCitySync,
  weather,
  selectedCityHint,
  onAskAIWithPrompt,
}: IndiaCityIntelligenceProps = {}) {
  const [cities, setCities] = useState<CityRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearchingCity, setIsSearchingCity] = useState(false);
  const [cityLookupError, setCityLookupError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('highest');
  const [selectedCityName, setSelectedCityName] = useState('Delhi');
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [comparedCities, setComparedCities] = useState<string[]>(['Delhi', 'Ludhiana', 'Bhubaneswar']);
  const lastHintAppliedRef = React.useRef<string | undefined>(undefined);

  const loadCities = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/air-quality/cities');
      if (!response.ok) {
        setCities([]);
        return;
      }
      const body = await response.json();
      setCities(Array.isArray(body.data) ? body.data : []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadCities();
  }, []);

  useEffect(() => {
    if (!selectedCityHint || cities.length === 0) return;
    if (lastHintAppliedRef.current === selectedCityHint) return;
    const normalizedHint = selectedCityHint.trim().toLowerCase();
    const match = cities.find((c) => c.city.toLowerCase() === normalizedHint);
    if (match) {
      lastHintAppliedRef.current = selectedCityHint;
      setSelectedCityName(match.city);
      setSelectedStationId(null);
    }
  }, [selectedCityHint, cities]);

  const lookupAnyCpcbCity = async (cityQuery: string) => {
    const trimmed = cityQuery.trim();
    if (!trimmed) return;
    setIsSearchingCity(true);
    setCityLookupError(null);
    try {
      const response = await fetch(`/api/air-quality/city/${encodeURIComponent(trimmed)}`);
      if (!response.ok) {
        setCityLookupError(`Could not retrieve CPCB stations for "${trimmed}".`);
        return;
      }
      const body = await response.json();
      const stations = Array.isArray(body.data) ? (body.data as CpcbStationObservation[]) : [];
      if (stations.length === 0) {
        setCityLookupError(`No verified CPCB monitoring stations found for "${trimmed}".`);
        return;
      }
      const sorted = [...stations].sort((a, b) => (b.aqiValue ?? -1) - (a.aqiValue ?? -1));
      const rep = sorted[0];
      const newRow: CityRow = {
        city: rep.city || trimmed,
        state: rep.state || 'India',
        representativeStation: rep,
        allStations: sorted,
        stationCount: sorted.length,
        available: true,
      };
      setCities((prev) => {
        const filtered = prev.filter((c) => c.city.toLowerCase() !== newRow.city.toLowerCase());
        return [newRow, ...filtered];
      });
      setQuery('');
      setStateFilter('all');
      setSelectedCityName(newRow.city);
      setSelectedStationId(rep.stationId);
    } catch {
      setCityLookupError(`Network error while looking up "${trimmed}".`);
    } finally {
      setIsSearchingCity(false);
    }
  };

  const states = useMemo(
    () => ['all', ...Array.from(new Set(cities.map((city) => city.state))).sort()],
    [cities]
  );

  const visibleCities = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = cities.filter((city) => {
      const matchesQuery =
        !normalizedQuery ||
        city.city.toLowerCase().includes(normalizedQuery) ||
        city.state.toLowerCase().includes(normalizedQuery);
      const matchesState = stateFilter === 'all' || city.state === stateFilter;
      return matchesQuery && matchesState;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'city') return a.city.localeCompare(b.city);
      if (sortMode === 'state') return a.state.localeCompare(b.state);
      if (sortMode === 'freshness') {
        const aTime = a.representativeStation?.observationTimestamp
          ? Date.parse(a.representativeStation.observationTimestamp) || 0
          : 0;
        const bTime = b.representativeStation?.observationTimestamp
          ? Date.parse(b.representativeStation.observationTimestamp) || 0
          : 0;
        return bTime - aTime;
      }
      const aAqi = a.representativeStation?.aqiValue ?? -1;
      const bAqi = b.representativeStation?.aqiValue ?? -1;
      return sortMode === 'highest' ? bAqi - aAqi : aAqi - bAqi;
    });
  }, [cities, query, stateFilter, sortMode]);

  const selectedCity = cities.find((city) => city.city === selectedCityName) ?? null;
  const activeStation = useMemo(() => {
    if (!selectedCity) return null;
    if (selectedStationId) {
      const match = selectedCity.allStations.find((s) => s.stationId === selectedStationId);
      if (match) return match;
    }
    return selectedCity.representativeStation ?? selectedCity.allStations[0] ?? null;
  }, [selectedCity, selectedStationId]);

  const comparedRows = cities.filter((city) => comparedCities.includes(city.city));

  const handleSelectCity = (cityName: string) => {
    setSelectedCityName(cityName);
    setSelectedStationId(null);
  };

  useEffect(() => {
    onStationSelect?.(activeStation);
    if (selectedCity && activeStation && onCitySync) {
      onCitySync({
        city: selectedCity.city,
        state: selectedCity.state,
        latitude: activeStation.latitude,
        longitude: activeStation.longitude,
        station: activeStation,
      });
    }
  }, [selectedCity, activeStation, onStationSelect, onCitySync]);

  const toggleCompare = (cityName: string) => {
    setComparedCities((current) =>
      current.includes(cityName)
        ? current.filter((name) => name !== cityName)
        : current.length < 4
          ? [...current, cityName]
          : current
    );
  };

  const pollutantEntries = selectedCity?.representativeStation
    ? Object.entries(selectedCity.representativeStation.pollutantMeasurements)
    : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-6xl mx-auto">
      <section className="border-b border-[#F0EFE6]/10 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#9BAF9C]">
              Indian Ground Monitoring
            </span>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#F0EFE6]">
              Air Quality Intelligence
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#9BAF9C]">
              Verified CPCB station observations, organized without presenting one station as a city-wide average.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadCities()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#F0EFE6]/10 bg-[#0B1420] px-4 py-2 text-xs font-semibold text-[#F0EFE6]"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-4 sm:grid-cols-[1fr_180px_180px]">
        <label className="relative">
          <span className="sr-only">Search cities or states</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BAF9C]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search city or state"
            className="h-11 w-full rounded-xl border border-[#F0EFE6]/10 bg-[#080D12] pl-10 pr-3 text-sm text-[#F0EFE6] outline-none focus:border-[#477B60]"
          />
        </label>
        <label>
          <span className="sr-only">Filter by state</span>
          <select
            value={stateFilter}
            onChange={(event) => setStateFilter(event.target.value)}
            className="h-11 w-full rounded-xl border border-[#F0EFE6]/10 bg-[#080D12] px-3 text-sm text-[#F0EFE6]"
          >
            {states.map((state) => (
              <option key={state} value={state}>{state === 'all' ? 'All states' : state}</option>
            ))}
          </select>
        </label>
        <label className="relative">
          <span className="sr-only">Sort cities</span>
          <ArrowUpDown className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BAF9C]" />
          <select
            value={sortMode}
            onChange={(event) => setSortMode(event.target.value as SortMode)}
            className="h-11 w-full rounded-xl border border-[#F0EFE6]/10 bg-[#080D12] pl-9 pr-3 text-sm text-[#F0EFE6]"
          >
            <option value="highest">Highest AQI</option>
            <option value="lowest">Lowest AQI</option>
            <option value="freshness">Freshness</option>
            <option value="city">City name</option>
            <option value="state">State</option>
          </select>
        </label>
      </section>

      {isLoading ? (
        <div className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-8 text-sm text-[#9BAF9C]">
          Retrieving verified CPCB city observations…
        </div>
      ) : visibleCities.length === 0 ? (
        <div className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-8 space-y-4">
          <div className="flex items-start gap-3 text-sm text-[#9BAF9C]">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-400" />
            <div>
              <p className="font-semibold text-[#F0EFE6]">No matching city in the default 14-city overview</p>
              <p className="mt-1">
                Search live CPCB stations across India for &ldquo;{query.trim() || 'your city'}&rdquo;.
              </p>
            </div>
          </div>
          {query.trim().length >= 2 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isSearchingCity}
                onClick={() => void lookupAnyCpcbCity(query)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#477B60] hover:bg-[#3d6b53] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{isSearchingCity ? 'Querying CPCB...' : `Search Live CPCB Stations for "${query.trim()}"`}</span>
              </button>
              {cityLookupError && <span className="text-xs text-amber-300">{cityLookupError}</span>}
            </div>
          )}
        </div>
      ) : (
        <>
          <IndiaCityCardsStrip
            cities={visibleCities.map((c) => ({
              city: c.city,
              state: c.state,
              stationName: c.representativeStation?.stationName ?? null,
              aqiValue: c.representativeStation?.aqiValue ?? null,
              aqiCategory: c.representativeStation?.aqiCategory ?? null,
              dominantPollutant: c.representativeStation?.dominantPollutant ?? null,
              observationTimestamp: c.representativeStation?.observationTimestamp ?? null,
              freshnessStatus: c.representativeStation?.freshnessStatus ?? 'unavailable',
              stationCount: c.allStations.length,
            }))}
            selectedCityName={selectedCityName}
            onSelectCity={handleSelectCity}
          />

          {selectedCity && activeStation && (
            <IndiaCityDetailPanel
              station={activeStation}
              allStations={selectedCity.allStations}
              onSelectStationId={setSelectedStationId}
              weather={weather}
              onAskAI={onAskAIWithPrompt}
            />
          )}

          <section className="overflow-hidden rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70">
            <div className="hidden grid-cols-[1.1fr_1fr_100px_1fr_120px_74px] gap-3 border-b border-[#F0EFE6]/10 px-5 py-3 text-[10px] font-mono uppercase tracking-wider text-[#9BAF9C] md:grid">
              <span>City / state</span>
              <span>Station</span>
              <span>CPCB AQI</span>
              <span>Dominant pollutant</span>
              <span>Observed</span>
              <span>Compare</span>
            </div>
            {visibleCities.map((city) => {
              const station = city.representativeStation;
              return (
                <button
                  type="button"
                  key={`${city.state}-${city.city}`}
                  onClick={() => setSelectedCityName(city.city)}
                  className={`grid w-full grid-cols-1 gap-3 border-b border-[#F0EFE6]/10 px-5 py-4 text-left transition last:border-b-0 md:grid-cols-[1.1fr_1fr_100px_1fr_120px_74px] ${
                    selectedCityName === city.city ? 'bg-[#10231D]/70' : 'hover:bg-[#10231D]/35'
                  }`}
                >
                  <div>
                    <div className="font-serif font-bold text-[#F0EFE6]">{city.city}</div>
                    <div className="mt-1 text-xs text-[#9BAF9C]">{city.state}</div>
                  </div>
                  <div className="min-w-0 text-xs text-[#F0EFE6]">
                    {station ? station.stationName : 'No validated station'}
                  </div>
                  <div className="font-mono text-xl font-bold text-[#F0EFE6]">
                    {station?.aqiValue ?? '—'}
                  </div>
                  <div className="text-xs text-[#9BAF9C]">
                    {station?.dominantPollutant ?? 'Unavailable'}
                  </div>
                  <div className="text-xs text-[#9BAF9C]">
                    {station?.observationTimestamp && station.observationTimestamp !== 'unknown'
                      ? new Date(station.observationTimestamp).toLocaleString()
                      : 'Unknown'}
                  </div>
                  <div
                    role="checkbox"
                    aria-checked={comparedCities.includes(city.city)}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleCompare(city.city);
                    }}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                      comparedCities.includes(city.city)
                        ? 'border-[#477B60] bg-[#477B60]'
                        : 'border-[#F0EFE6]/15'
                    }`}
                  >
                    {comparedCities.includes(city.city) ? '✓' : ''}
                  </div>
                </button>
              );
            })}
          </section>

          {comparedRows.length > 0 && (
            <section className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-5">
              <div className="mb-4 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#78A8CE]" />
                <h2 className="font-serif text-lg font-bold">City comparison</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {comparedRows.map((city) => (
                  <div key={city.city} className="rounded-2xl border border-[#F0EFE6]/10 bg-[#080D12]/70 p-4">
                    <div className="text-sm font-semibold">{city.city}</div>
                    <div className="text-xs text-[#9BAF9C]">{city.state}</div>
                    {city.representativeStation ? (
                      <>
                        <div className="mt-3 font-mono text-3xl font-bold">
                          {city.representativeStation.aqiValue ?? '—'}
                        </div>
                        <div className="mt-1 text-xs text-[#9BAF9C]">
                          {city.representativeStation.aqiCategory}
                        </div>
                        <div className="mt-3 text-[11px] leading-relaxed text-[#9BAF9C]">
                          {city.representativeStation.stationName}
                        </div>
                      </>
                    ) : (
                      <div className="mt-3 text-xs text-[#9BAF9C]">No verified station currently available.</div>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] text-[#9BAF9C]">
                Comparison rows use the highest-AQI available station in each city, not a city-wide average.
              </p>
            </section>
          )}

          {selectedCity && !activeStation && (
            <section className="rounded-3xl border border-[#F0EFE6]/10 bg-[#0B1420]/70 p-6">
              <div className="flex items-center gap-2 border-b border-[#F0EFE6]/10 pb-3">
                <Building2 className="h-4 w-4 text-[#477B60]" />
                <h2 className="font-serif text-lg font-bold">{selectedCity.city} monitoring stations</h2>
              </div>
              <p className="mt-4 text-sm text-[#9BAF9C]">
                No verified CPCB monitoring station is currently available for this location.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
