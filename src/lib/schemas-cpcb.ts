/**
 * Zod schemas for CPCB data.gov.in API response validation.
 * Used by CpcbDataGovInProvider to validate responses before processing.
 */

import { z } from 'zod';

// ─── Individual Record Schema ─────────────────────────────────────────────────

export const DataGovInRecordSchema = z.object({
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  station: z.string().min(1, 'Station name is required'),
  last_update: z.string().optional(),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional(),
  pollutant_id: z.string().optional(),
  min_value: z.union([z.string(), z.number()]).optional(),
  max_value: z.union([z.string(), z.number()]).optional(),
  avg_value: z.union([z.string(), z.number()]).optional(),
});

// ─── API Response Schema ──────────────────────────────────────────────────────

export const DataGovInApiResponseSchema = z.object({
  total: z.union([z.string(), z.number()]).optional(),
  count: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
  offset: z.union([z.string(), z.number()]).optional(),
  records: z.array(DataGovInRecordSchema),
});

// ─── API Route Query Schemas ──────────────────────────────────────────────────

export const StationsQuerySchema = z.object({
  state: z.string().min(1, 'state is required').max(100),
  city: z.string().min(1, 'city is required').max(100),
});

export const NearestQuerySchema = z.object({
  lat: z.coerce.number().min(6).max(38, 'Latitude must be within India (6°N–38°N)'),
  lng: z.coerce.number().min(68).max(98, 'Longitude must be within India (68°E–98°E)'),
  radius: z.coerce.number().min(1).max(500).optional().default(100),
  city: z.string().min(1).max(100).optional(),
  state: z.string().min(1).max(100).optional(),
});

export const StationIdSchema = z.object({
  stationId: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/, 'Invalid station ID format'),
});

export const CityQuerySchema = z.object({
  city: z.string().min(1).max(100),
  state: z.string().max(100).optional(),
});
