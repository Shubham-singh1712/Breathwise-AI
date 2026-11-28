import { z } from 'zod';

export interface RawPollutantObservations {
  observationTimeIso: string;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null; // in µg/m³
  pm10: number | null; // in µg/m³
  no2: number | null;  // in µg/m³
  o3: number | null;   // in µg/m³
  so2: number | null;  // in µg/m³
  co: number | null;   // in mg/m³
}

export interface HourlyAirQualityForecastItem {
  timeIso: string;
  timeDisplay: string;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  isForecastSimulation: true;
}

export interface AirQualityProviderResponse {
  current: RawPollutantObservations;
  forecasts: HourlyAirQualityForecastItem[];
  providerName: string;
  attribution: string;
  retrievalTimestamp: string;
}

// Zod schema for runtime validation of external Open-Meteo response
const OpenMeteoAirQualitySchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  timezone: z.string().optional(),
  current: z.object({
    time: z.string().optional(),
    us_aqi: z.number().nullable().optional(),
    european_aqi: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
    sulphur_dioxide: z.number().nullable().optional(),
    carbon_monoxide: z.number().nullable().optional(),
  }).optional(),
  hourly: z.object({
    time: z.array(z.string()).optional(),
    us_aqi: z.array(z.number().nullable()).optional(),
    european_aqi: z.array(z.number().nullable()).optional(),
    pm2_5: z.array(z.number().nullable()).optional(),
    pm10: z.array(z.number().nullable()).optional(),
  }).optional(),
});

export class AirQualityProvider {
  private static readonly BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  private static readonly TIMEOUT_MS = 7500;

  /**
   * Fetches real-time air quality observations and 48-hour forecasts from Open-Meteo.
   * Handles missing measurements as null without substituting zero.
   */
  public async fetchAirQuality(lat: number, lng: number): Promise<AirQualityProviderResponse> {
    const url = new URL(AirQualityProvider.BASE_URL);
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lng.toFixed(4));
    url.searchParams.set(
      'current',
      'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
    );
    url.searchParams.set('hourly', 'pm2_5,pm10,us_aqi,european_aqi');
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '2');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), AirQualityProvider.TIMEOUT_MS);

    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Open-Meteo Air Quality API returned HTTP ${response.status}: ${response.statusText}`);
      }

      const json = await response.json();
      const parsed = OpenMeteoAirQualitySchema.safeParse(json);

      if (!parsed.success) {
        throw new Error(`Invalid response structure from Open-Meteo Air Quality API: ${parsed.error.message}`);
      }

      const rawCurrent = parsed.data.current || {};
      const observationTime = rawCurrent.time ? new Date(rawCurrent.time).toISOString() : new Date().toISOString();

      // Safely parse individual pollutant measurements.
      // NEVER substitute 0 for missing/null measurements!
      const current: RawPollutantObservations = {
        observationTimeIso: observationTime,
        usAqi: rawCurrent.us_aqi !== undefined && rawCurrent.us_aqi !== null ? Math.round(rawCurrent.us_aqi) : null,
        europeanAqi:
          rawCurrent.european_aqi !== undefined && rawCurrent.european_aqi !== null
            ? Math.round(rawCurrent.european_aqi)
            : null,
        pm25: rawCurrent.pm2_5 !== undefined && rawCurrent.pm2_5 !== null ? Math.round(rawCurrent.pm2_5 * 10) / 10 : null,
        pm10: rawCurrent.pm10 !== undefined && rawCurrent.pm10 !== null ? Math.round(rawCurrent.pm10 * 10) / 10 : null,
        no2:
          rawCurrent.nitrogen_dioxide !== undefined && rawCurrent.nitrogen_dioxide !== null
            ? Math.round(rawCurrent.nitrogen_dioxide * 10) / 10
            : null,
        o3: rawCurrent.ozone !== undefined && rawCurrent.ozone !== null ? Math.round(rawCurrent.ozone * 10) / 10 : null,
        so2:
          rawCurrent.sulphur_dioxide !== undefined && rawCurrent.sulphur_dioxide !== null
            ? Math.round(rawCurrent.sulphur_dioxide * 10) / 10
            : null,
        // Open-Meteo returns carbon_monoxide in µg/m³. Convert to standard mg/m³:
        co:
          rawCurrent.carbon_monoxide !== undefined && rawCurrent.carbon_monoxide !== null
            ? Math.round((rawCurrent.carbon_monoxide / 1000) * 100) / 100
            : null,
      };

      // Extract hourly forecasts (strictly separated from current observation)
      const hourly = parsed.data.hourly || {};
      const times: string[] = hourly.time || [];
      const hourlyUsAqi: (number | null)[] = hourly.us_aqi || [];
      const hourlyEuAqi: (number | null)[] = hourly.european_aqi || [];
      const hourlyPm25: (number | null)[] = hourly.pm2_5 || [];
      const hourlyPm10: (number | null)[] = hourly.pm10 || [];

      // Find index starting right after the current observation hour
      const nowMs = Date.now();
      const forecasts: HourlyAirQualityForecastItem[] = [];

      for (let i = 0; i < times.length; i++) {
        const itemDate = new Date(times[i]);
        if (itemDate.getTime() >= nowMs - 30 * 60 * 1000) {
          forecasts.push({
            timeIso: itemDate.toISOString(),
            timeDisplay: times[i].length >= 16 ? times[i].substring(11, 16) : `${i}:00`,
            usAqi: hourlyUsAqi[i] !== undefined && hourlyUsAqi[i] !== null ? Math.round(hourlyUsAqi[i]!) : null,
            europeanAqi:
              hourlyEuAqi[i] !== undefined && hourlyEuAqi[i] !== null ? Math.round(hourlyEuAqi[i]!) : null,
            pm25: hourlyPm25[i] !== undefined && hourlyPm25[i] !== null ? Math.round(hourlyPm25[i]! * 10) / 10 : null,
            pm10: hourlyPm10[i] !== undefined && hourlyPm10[i] !== null ? Math.round(hourlyPm10[i]! * 10) / 10 : null,
            isForecastSimulation: true,
          });
        }
        if (forecasts.length >= 24) break; // Keep next 24 hours
      }

      return {
        current,
        forecasts,
        providerName: 'Open-Meteo Atmospheric Chemistry & Air Quality Service',
        attribution: 'Data provided by Open-Meteo (CAMS / Copernicus Atmosphere Monitoring Service models)',
        retrievalTimestamp: new Date().toISOString(),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const airQualityProvider = new AirQualityProvider();

