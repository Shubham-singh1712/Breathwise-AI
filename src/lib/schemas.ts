import { z } from 'zod';

export const HouseholdContextSchema = z.object({
  hasInfantsOrChildren: z.boolean().default(false),
  hasElderlyMembers: z.boolean().default(false),
  hasRespiratoryCondition: z.boolean().default(false),
  hasHeartCondition: z.boolean().default(false),
  petsGoOutdoors: z.boolean().default(false),
});

export const PersonalPreferencesSchema = z.object({
  maskPreference: z.enum(['willing_to_wear', 'only_severe', 'unwilling']).default('willing_to_wear'),
  hasHomeAirPurifier: z.boolean().default(false),
  purifierHePaRated: z.boolean().default(false),
  canWorkFromHome: z.boolean().default(false),
  hasIndoorPlants: z.boolean().default(false),
});

export const UserProfileSchema = z.object({
  locationName: z.string().min(2, 'Location name must be at least 2 characters').max(100),
  coordinates: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }).optional(),
  commuteMethod: z.enum([
    'walk',
    'bicycle',
    'metro_train',
    'bus',
    'car_solo',
    'carpool',
    'remote_work',
  ]),
  dailyOutdoorTimeHours: z.number().min(0, 'Hours must be 0 or more').max(24, 'Cannot exceed 24 hours'),
  outdoorActivityLevel: z.enum(['minimal', 'moderate', 'high_intensity']),
  preferredAqiScale: z.enum(['in_cpcb', 'us_epa', 'eu_eaqi']).optional().default('in_cpcb'),
  householdContext: HouseholdContextSchema,
  personalPreferences: PersonalPreferencesSchema,
  lastUpdated: z.string().optional(),
});

export const ChatMessageRequestSchema = z.object({
  question: z.string().trim().min(2, 'Please enter a question with at least 2 characters').max(500, 'Question too long (max 500 characters)'),
  locationName: z.string().optional(),
  currentAqi: z.number().optional(),
  dominantPollutant: z.string().optional(),
  profile: UserProfileSchema.partial().optional(),
  conversationHistory: z.array(z.object({
    sender: z.enum(['user', 'assistant']),
    text: z.string(),
  })).optional().default([]),
});

export const AirQualityQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  city: z.string().optional(),
});

export const LocationSearchQuerySchema = z.object({
  query: z.string().min(2, 'Query must be at least 2 characters').max(80),
});

