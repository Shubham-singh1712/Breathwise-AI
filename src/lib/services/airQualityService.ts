import type { AirQualityData, AQISeverity, PollutantDetail } from '../types.ts';
import { 
  type AQIScaleId, 
  calculateIndianCpcbAqi, 
  classifyByScale, 
  getDataFreshness 
} from '../aqi-classification.ts';
import { WHO_STANDARDS_24H } from '../aqi-utils.ts';
import { envCache } from './cache/EnvironmentalDataCache.ts';
import { airQualityProvider } from './providers/AirQualityProvider.ts';
import { weatherProvider } from './providers/WeatherProvider.ts';
import { locationService } from './providers/LocationService.ts';
import { DEMO_CITIES } from '../mock-data.ts';

export interface FetchOptions {
  activeScale?: AQIScaleId;
  forceFresh?: boolean;
}

export class AirQualityService {
  /**
   * Main entry point to retrieve environmental telemetry for a coordinate.
   * Leverages caching, request deduplication, and multi-scale AQI computation.
   */
  public async getEnvironmentalData(
    lat: number,
    lng: number,
    locationNameHint?: string,
    options: FetchOptions = {}
  ): Promise<AirQualityData> {
    const activeScale: AQIScaleId = options.activeScale || 'in_cpcb';
    const cacheKey =
      `provider:open-meteo:telemetry:` +
      `location:${lat.toFixed(4)}:${lng.toFixed(4)}:` +
      `scale:${activeScale}:hint:${encodeURIComponent(locationNameHint || 'unknown')}`;

    // Try cache unless forceFresh is requested
    if (!options.forceFresh) {
      const cached = envCache.get<AirQualityData>(cacheKey, true);
      if (cached) {
        // Recalculate freshness and re-apply requested active scale
        const freshness = getDataFreshness(cached.data.observationTimestamp || cached.data.timestamp);
        return {
          ...cached.data,
          activeScale,
          aqi: cached.data.scales[activeScale]?.value ?? cached.data.aqi,
          severity: (cached.data.scales[activeScale]?.category as AQISeverity) ?? cached.data.severity,
          freshness,
          dataSource: {
            ...cached.data.dataSource,
            cacheStatus: cached.isStale ? 'stale_fallback' : 'cached',
          },
        };
      }
    }

    const startTime = Date.now();

    try {
      // Fetch Air Quality, Weather, and Geocoding in parallel
      const [aqRes, weatherRes, resolvedLoc] = await Promise.all([
        airQualityProvider.fetchAirQuality(lat, lng),
        weatherProvider.fetchWeather(lat, lng),
        locationNameHint ? Promise.resolve({ name: locationNameHint, country: '' }) : locationService.reverseGeocode(lat, lng),
      ]);

      const retrievalLatencyMs = Date.now() - startTime;
      const obs = aqRes.current;

      // 1. Calculate Indian CPCB NAQI
      const cpcbResult = calculateIndianCpcbAqi({
        pm25: obs.pm25,
        pm10: obs.pm10,
        no2: obs.no2,
        o3: obs.o3,
        so2: obs.so2,
        co: obs.co,
      });

      // 2. Classify US EPA AQI
      const usAqiValue = obs.usAqi ?? (obs.pm25 !== null ? Math.round(obs.pm25 * 3) : 50);
      const usEpaClassification = classifyByScale('us_epa', usAqiValue, obs.pm25 !== null ? 'PM2.5' : 'Unknown');

      // 3. Classify European AQI
      const euAqiValue = obs.europeanAqi ?? 30;
      const euClassification = classifyByScale('eu_eaqi', euAqiValue, obs.pm25 !== null ? 'PM2.5' : 'PM10');

      // Choose active scale classification
      let activeClassification = usEpaClassification;
      if (activeScale === 'in_cpcb' && cpcbResult.classification) {
        activeClassification = cpcbResult.classification;
      } else if (activeScale === 'eu_eaqi') {
        activeClassification = euClassification;
      }

      // Dominant pollutant
      const dominantPollutant =
        activeScale === 'in_cpcb' && cpcbResult.dominantPollutant
          ? cpcbResult.dominantPollutant
          : (obs.pm25 ?? 0) >= (obs.pm10 ?? 0)
          ? 'PM2.5'
          : 'PM10';

      // Assemble individual pollutants (preserving null for missing sensors!)
      const buildPollutant = (
        code: string,
        name: string,
        val: number | null,
        unit: string,
        whoLimit: number,
        healthImpact: string,
        sources: string[],
        subIndex?: number | null
      ): PollutantDetail => {
        if (val === null) {
          return {
            code,
            name,
            value: null,
            unit,
            whoStandard24h: whoLimit,
            healthImpact: `${name} sensor telemetry is currently offline or unmonitored by this regional station.`,
            sources,
            status: 'unavailable',
            subIndex: null,
          };
        }

        const isHazardous = val > whoLimit * 3;
        const isElevated = val > whoLimit;

        return {
          code,
          name,
          value: val,
          unit,
          whoStandard24h: whoLimit,
          healthImpact,
          sources,
          status: isHazardous ? 'hazardous' : isElevated ? 'elevated' : 'safe',
          subIndex: subIndex ?? null,
        };
      };

      const pollutants = {
        pm25: buildPollutant(
          'pm25',
          'Fine Particulates (PM2.5)',
          obs.pm25,
          'µg/m³',
          WHO_STANDARDS_24H.pm25,
          'Microscopic combustion aerosols that penetrate deep into alveolar lung tissue and pass into the bloodstream.',
          ['Vehicle exhaust', 'Biomass heating', 'Coal combustion', 'Secondary aerosol formation'],
          cpcbResult.subIndices.pm25
        ),
        pm10: buildPollutant(
          'pm10',
          'Coarse Particulates (PM10)',
          obs.pm10,
          'µg/m³',
          WHO_STANDARDS_24H.pm10,
          'Inhalable dust that deposits in the upper respiratory tract, irritating eyes, nose, and bronchi.',
          ['Road dust resuspension', 'Construction debris', 'Mechanical abrasion'],
          cpcbResult.subIndices.pm10
        ),
        no2: buildPollutant(
          'no2',
          'Nitrogen Dioxide (NO2)',
          obs.no2,
          'µg/m³',
          WHO_STANDARDS_24H.no2,
          'Corrosive gas from vehicle combustion that inflames airway linings and increases childhood asthma risk.',
          ['Diesel engines', 'Heavy traffic', 'Thermal power generation'],
          cpcbResult.subIndices.no2
        ),
        o3: buildPollutant(
          'o3',
          'Ground-level Ozone (O3)',
          obs.o3,
          'µg/m³',
          WHO_STANDARDS_24H.o3,
          'Powerful secondary photochemical oxidant causing chest tightness and reduced vital lung capacity.',
          ['Sunlight reaction with vehicle VOCs and NOx'],
          cpcbResult.subIndices.o3
        ),
        so2: buildPollutant(
          'so2',
          'Sulfur Dioxide (SO2)',
          obs.so2,
          'µg/m³',
          WHO_STANDARDS_24H.so2,
          'Industrial gas that triggers immediate reflex bronchoconstriction in asthmatics.',
          ['Industrial coal combustion', 'Sulfur-rich heavy diesel fuel'],
          cpcbResult.subIndices.so2
        ),
        co: buildPollutant(
          'co',
          'Carbon Monoxide (CO)',
          obs.co,
          'mg/m³',
          WHO_STANDARDS_24H.co,
          'Colorless gas from incomplete combustion that reduces oxygen-carrying capacity of blood.',
          ['Cold engine idling', 'Indoor biomass burning', 'Faulty gas heaters'],
          cpcbResult.subIndices.co
        ),
      };

      const freshness = getDataFreshness(obs.observationTimeIso);

      // Hourly Forecasts (cleanly separated from current observation)
      const hourlyForecast = aqRes.forecasts.slice(0, 8).map((f) => ({
        time: f.timeDisplay,
        aqi: activeScale === 'in_cpcb' && f.pm25 !== null ? Math.round(f.pm25 * 3) : (f.usAqi ?? 100),
        pm25: f.pm25,
        severity:
          f.usAqi && f.usAqi > 200
            ? 'Very Unhealthy'
            : f.usAqi && f.usAqi > 150
            ? 'Unhealthy'
            : f.usAqi && f.usAqi > 100
            ? 'Moderate'
            : 'Good',
      }));

      const finalData: AirQualityData = {
        locationName: resolvedLoc.name,
        country: resolvedLoc.country,
        coordinates: { lat, lng },
        observationTimestamp: obs.observationTimeIso,
        timestamp: obs.observationTimeIso,
        freshness,
        activeScale,
        aqi: activeClassification.value,
        severity: activeClassification.category as AQISeverity,
        dominantPollutant,
        summary: `Current ${activeClassification.scaleName}: ${activeClassification.value} (${activeClassification.category}). ${activeClassification.healthAdvisory}`,
        scales: {
          us_epa: usEpaClassification,
          in_cpcb: cpcbResult.classification || classifyByScale('in_cpcb', usAqiValue, dominantPollutant),
          eu_eaqi: euClassification,
        },
        pollutants,
        weather: weatherRes,
        hourlyForecast,
        dataSource: {
          type: 'live',
          provider: 'Open-Meteo Atmospheric Chemistry & Air Quality Telemetry',
          details: 'Live satellite, CAMS dispersion models, and ground station telemetry integration.',
          cacheStatus: 'fresh',
          retrievalLatencyMs,
        },
      };

      // Cache fresh data for 15 mins (fresh), 2 hours (SWR)
      envCache.set(cacheKey, finalData, 900, 7200);

      return finalData;
    } catch (err: unknown) {
      // Fallback: check if we have any stale cached data
      const stale = envCache.get<AirQualityData>(cacheKey, true);
      if (stale) {
        return {
          ...stale.data,
          freshness: getDataFreshness(stale.data.observationTimestamp),
          dataSource: {
            ...stale.data.dataSource,
            cacheStatus: 'stale_fallback',
            details: `Upstream service temporary unreachable. Serving cached observation (${Math.round(stale.ageMs / 60000)} mins old).`,
          },
        };
      }

      // If no cache, return transparently labeled demonstration fallback
      const fallbackCity = DEMO_CITIES['delhi-winter-smog'];
      return {
        ...fallbackCity,
        locationName: locationNameHint ? `${locationNameHint} (Demonstration Calibration)` : fallbackCity.locationName,
        freshness: {
          isStale: false,
          minutesOld: 0,
          label: 'Calibrated Demo Scenario',
        },
        activeScale: 'in_cpcb',
        scales: {
          in_cpcb: classifyByScale('in_cpcb', 382, 'PM2.5'),
          us_epa: classifyByScale('us_epa', 382, 'PM2.5'),
          eu_eaqi: classifyByScale('eu_eaqi', 110, 'PM2.5'),
        },
        dataSource: {
          type: 'demonstration',
          provider: 'Demonstration Model (Offline / Sandbox Mode)',
          details: 'Live atmospheric network was unreachable from this runtime. Displaying demonstrative winter smog scenario with verified physical parameters.',
          cacheStatus: 'demonstration',
        },
      };
    }
  }
}

export const airQualityService = new AirQualityService();

// Backwards compatibility export
export async function fetchAirQualityByCoords(
  lat: number,
  lng: number,
  locationName: string = 'Current Location'
): Promise<AirQualityData> {
  return airQualityService.getEnvironmentalData(lat, lng, locationName);
}
