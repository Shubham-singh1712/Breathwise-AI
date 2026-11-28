import { NextRequest } from 'next/server';
import { generateAIResponse } from '@/lib/services/aiService';
import { AirQualityData, UserProfile } from '@/lib/types';
import { UserProfileSchema } from '@/lib/schemas';
import { checkRateLimit, getClientIp, parseLimitedJson, secureJson } from '@/lib/server/security';
import { z } from 'zod';

const AiRequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  airQuality: z.object({
    locationName: z.string().max(150),
    aqi: z.number().min(0).max(1000),
    severity: z.string().max(60),
    activeScale: z.enum(['in_cpcb', 'us_epa', 'eu_eaqi']),
    dominantPollutant: z.string().max(20),
  }).passthrough().optional(),
  profile: UserProfileSchema.partial().optional(),
  conversationHistory: z.array(z.object({
    sender: z.enum(['user', 'assistant']),
    text: z.string().max(1000),
  })).max(20).optional(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const throttled = checkRateLimit(`ai:${ip}`, 20, 60 * 1000);
  if (!throttled.allowed) {
    const res = secureJson({ error: 'Too many AI requests. Please slow down.' }, { status: 429 });
    res.headers.set('Retry-After', String(throttled.retryAfterSeconds));
    return res;
  }

  try {
    const parseResult = await parseLimitedJson(request, AiRequestSchema, 32 * 1024);
    if (!parseResult.ok) {
      return parseResult.response;
    }

    const { question, profile, conversationHistory, airQuality } = parseResult.data;

    const airQualityContext = (airQuality as unknown as AirQualityData) || undefined;
    const userProfileContext = (profile as unknown as UserProfile) || undefined;

    const response = await generateAIResponse({
      question,
      airQuality: airQualityContext,
      profile: userProfileContext,
      conversationHistory,
    });

    return secureJson({
      success: true,
      data: response,
    });
  } catch {
    return secureJson(
      { error: 'AI Assistant processing failed' },
      { status: 500 }
    );
  }
}
