import { z } from 'zod';
import { evaluateInversionRisk, formatDegreesToCompass } from '../../aqi-utils.ts';

export interface WeatherObservation {
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDegrees: number;
  windDirectionCompass: string;
  atmosphericPressureHpa: number;
  precipitationMm: number;
  precipitationProbabilityPercent: number;
  weatherCode: number;
  weatherConditionLabel: string;
  inversionRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  inversionExplanation: string;
  weatherPollutionSeparationDisclaimer: string;
}

export function mapWmoWeatherCodeToCondition(code: number): string {
  switch (code) {
    case 0:
      return 'Clear Sky';
    case 1:
      return 'Mainly Clear';
    case 2:
      return 'Partly Cloudy';
    case 3:
      return 'Overcast';
    case 45:
      return 'Fog / Low Stratus';
    case 48:
      return 'Depositing Rime Fog';
    case 51:
      return 'Light Drizzle';
    case 53:
      return 'Moderate Drizzle';
    case 55:
      return 'Dense Drizzle';
    case 61:
      return 'Slight Rain';
    case 63:
      return 'Moderate Rain';
    case 65:
      return 'Heavy Rain';
    case 71:
      return 'Slight Snowfall';
    case 73:
      return 'Moderate Snowfall';
    case 75:
      return 'Heavy Snowfall';
    case 77:
      return 'Snow Grains';
    case 80:
    case 81:
    case 82:
      return 'Rain Showers';
    case 85:
    case 86:
      return 'Snow Showers';
    case 95:
      return 'Thunderstorm';
    case 96:
    case 99:
      return 'Thunderstorm with Hail';
    default:
      return 'Variable Atmospheric Conditions';
  }
}

const OpenMeteoWeatherSchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  current: z.object({
    temperature_2m: z.number().nullable().optional(),
    relative_humidity_2m: z.number().nullable().optional(),
    surface_pressure: z.number().nullable().optional(),
    wind_speed_10m: z.number().nullable().optional(),
    wind_direction_10m: z.number().nullable().optional(),
    precipitation: z.number().nullable().optional(),
    weather_code: z.number().nullable().optional(),
  }).optional(),
  hourly: z.object({
    precipitation_probability: z.array(z.number().nullable()).optional(),
  }).optional(),
});

export class WeatherProvider {
  private static readonly BASE_URL = 'https://api.open-meteo.com/v1/forecast';
  private static readonly TIMEOUT_MS = 7500;

  public async fetchWeather(lat: number, lng: number): Promise<WeatherObservation> {
    const url = new URL(WeatherProvider.BASE_URL);
    url.searchParams.set('latitude', lat.toFixed(4));
    url.searchParams.set('longitude', lng.toFixed(4));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m,precipitation,weather_code'
    );
    url.searchParams.set('hourly', 'precipitation_probability');
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '1');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WeatherProvider.TIMEOUT_MS);

    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Open-Meteo Weather API returned HTTP ${response.status}: ${response.statusText}`);
      }

      const json = await response.json();
      const parsed = OpenMeteoWeatherSchema.safeParse(json);

      if (!parsed.success) {
        throw new Error(`Invalid response structure from Open-Meteo Weather API: ${parsed.error.message}`);
      }

      const current = parsed.data.current || {};
      const tempC = current.temperature_2m ?? 20;
      const humidity = current.relative_humidity_2m ?? 50;
      const windSpeed = current.wind_speed_10m ?? 8;
      const windDir = current.wind_direction_10m ?? 0;
      const pressure = current.surface_pressure ?? 1013;
      const precip = current.precipitation ?? 0;
      const weatherCode = current.weather_code ?? 0;

      const hourlyProb = parsed.data.hourly?.precipitation_probability || [];
      const precipProb = hourlyProb.length > 0 && hourlyProb[0] !== null ? hourlyProb[0] : 0;

      const inversion = evaluateInversionRisk(tempC, windSpeed, humidity);

      return {
        temperatureC: Math.round(tempC * 10) / 10,
        humidityPercent: Math.round(humidity),
        windSpeedKmh: Math.round(windSpeed * 10) / 10,
        windDirectionDegrees: Math.round(windDir),
        windDirectionCompass: formatDegreesToCompass(windDir),
        atmosphericPressureHpa: Math.round(pressure),
        precipitationMm: Math.round(precip * 10) / 10,
        precipitationProbabilityPercent: Math.round(precipProb),
        weatherCode,
        weatherConditionLabel: mapWmoWeatherCodeToCondition(weatherCode),
        inversionRisk: inversion.risk,
        inversionExplanation: inversion.explanation,
        weatherPollutionSeparationDisclaimer:
          'Scientific Notice: Weather parameters govern atmospheric dispersion and particulate stagnation, but a pleasant weather condition (e.g., clear skies or cool breeze) does not imply absence of toxic particulate or chemical air pollution.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const weatherProvider = new WeatherProvider();
