import { NextRequest } from 'next/server';
import { z } from 'zod';
import { generateRecommendations } from '@/lib/services/recommendationService';
import { AirQualityData, UserProfile } from '@/lib/types';
import { UserProfileSchema } from '@/lib/schemas';
import { checkRateLimit, getClientIp, parseLimitedJson, secureJson } from '@/lib/server/security';

const RecommendationRequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  airQuality: z.object({
    locationName: z.string().max(150),
    aqi: z.number().min(0).max(1000),
    severity: z.string().max(60),
    activeScale: z.enum(['in_cpcb', 'us_epa', 'eu_eaqi']),
    dominantPollutant: z.string().max(20),
  }).passthrough(),
  profile: UserProfileSchema.partial().optional(),
  conversationHistory: z.array(z.object({
    sender: z.enum(['user', 'assistant']),
    text: z.string().max(1000),
  })).max(20).optional(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const throttled = checkRateLimit(`rec:${ip}`, 20, 60 * 1000);
  if (!throttled.allowed) {
    const res = secureJson({ error: 'Too many recommendation requests. Please slow down.' }, { status: 429 });
    res.headers.set('Retry-After', String(throttled.retryAfterSeconds));
    return res;
  }

  try {
    const parseResult = await parseLimitedJson(request, RecommendationRequestSchema, 32 * 1024);
    if (!parseResult.ok) {
      return parseResult.response;
    }
    const { question, airQuality, profile, conversationHistory } = parseResult.data;
    const aq = airQuality as unknown as AirQualityData;
    const userProfile = profile ? (profile as unknown as UserProfile) : undefined;

    const result = await generateRecommendations(question, aq, userProfile, conversationHistory);
    return secureJson({ success: true, data: result });
  } catch {
    return secureJson({ error: 'Recommendation generation failed' }, { status: 500 });
  }
}
