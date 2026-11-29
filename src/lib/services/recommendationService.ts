import { z } from 'zod';
import { generateAIResponse } from './aiService.ts';
import type { AirQualityData, UserProfile, Recommendation } from '../types.ts';
import { assessAirQualitySafety, hasVulnerableHousehold } from './airQualitySafety.ts';

/**
 * Zod schema for a single recommendation (mirrors Recommendation interface).
 */
const RecommendationSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.enum(['outdoor', 'commute', 'indoor', 'routine', 'family']),
  description: z.string(),
  reason: z.string(),
  recommendedAction: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  timeWindow: z.string().optional(),
  environmentalContext: z.string(),
  limitations: z.string().optional(),
  sourceReferences: z.array(z.string()).optional(),
});

/**
 * Overall AI response schema expected from Gemini.
 * It contains a short answer, optional summary, and an array of recommendations.
 */
const RecommendationsResponseSchema = z.object({
  answer: z.string(),
  summary: z.string().optional(),
  recommendations: z.array(RecommendationSchema),
  dataFreshness: z.string().optional(),
  limitations: z.string().optional(),
  suggestedFollowUps: z.array(z.string()).optional(),
});

type RecommendationsResponse = z.infer<typeof RecommendationsResponseSchema>;

/**
 * Deterministic fallback recommendations based on AQI severity.
 * This is used when the AI provider is unavailable or the response fails validation.
 */
function deterministicFallback(
  aq: AirQualityData,
  profile: UserProfile | undefined,
): RecommendationsResponse {
  const safety = assessAirQualitySafety(aq);
  if (safety.insufficientData) {
    return {
      answer: 'Reliable exposure guidance cannot be determined without a sufficiently recent, available air-quality reading.',
      summary: 'Current air-quality data is insufficient for a definitive activity recommendation.',
      recommendations: [{
        id: 'uncertainty-1',
        title: 'Use precaution and verify a current reading',
        category: 'routine',
        description: 'Avoid assuming outdoor air is safe until a fresh local observation is available.',
        reason: safety.uncertaintyReason ?? 'Air-quality data is unavailable or stale.',
        recommendedAction: 'Check a current monitoring station or regulator feed. Until verified, keep vulnerable members indoors and reduce intense outdoor activity.',
        priority: 'high',
        environmentalContext: 'No sufficient live observation is available.',
        limitations: safety.uncertaintyReason,
      }],
      dataFreshness: aq.freshness?.label ?? 'Unknown observation time',
      limitations: safety.uncertaintyReason,
    };
  }

  const base = {
    answer: `Based on the current AQI (${aq.aqi}) and weather conditions, here are some safe actions.`,
    recommendations: [] as Recommendation[],
    dataFreshness: aq.freshness.label,
  };

  // Simple rule: high severity => prioritize indoor actions
  if (safety.level === 'high' || safety.level === 'critical') {
    base.recommendations.push({
      id: 'indoor-1',
      title: 'Stay indoors and keep windows closed',
      category: 'indoor',
      description: 'Limit exposure to outdoor polluted air by staying inside with doors and windows shut.',
      reason: `AQI is ${aq.severity} (${aq.aqi}).`,
      recommendedAction: 'Close all external openings and use an air purifier if available.',
      priority: 'high',
      environmentalContext: `AQI ${aq.aqi} (${aq.severity}) with ${aq.weather.weatherConditionLabel}.`,
    });
  } else if (safety.level === 'elevated') {
    base.recommendations.push({
      id: 'exposure-1',
      title: 'Reduce outdoor exposure',
      category: 'outdoor',
      description: 'Reduce prolonged or high-intensity outdoor activity and avoid peak traffic areas.',
      reason: `AQI is ${aq.severity} (${aq.aqi}) on the ${aq.activeScale} scale.`,
      recommendedAction: 'Shorten outdoor exposure, postpone strenuous exercise, and consider a properly fitted respirator when unavoidable.',
      priority: 'high',
      environmentalContext: `AQI ${aq.aqi} (${aq.severity}) with ${aq.weather.weatherConditionLabel}.`,
    });
  } else {
    base.recommendations.push({
      id: 'outdoor-1',
      title: 'Outdoor activity is generally safe',
      category: 'outdoor',
      description: 'Air quality is acceptable for short outdoor activities.',
      reason: `AQI is ${aq.severity} (${aq.aqi}).`,
      recommendedAction: 'Proceed with outdoor plans, consider a light mask if sensitive.',
      priority: 'medium',
      environmentalContext: `AQI ${aq.aqi} (${aq.severity}) with ${aq.weather.weatherConditionLabel}.`,
    });
  }

  // Commute suggestion based on profile if present
  if (profile?.commuteMethod && profile.commuteMethod !== 'car_solo') {
    base.recommendations.push({
      id: 'commute-1',
      title: 'Choose low‑emission commute',
      category: 'commute',
      description: `Your preferred commute is ${profile.commuteMethod}. Consider a greener alternative when possible.`,
      reason: 'Reducing personal emissions helps overall air quality.',
      recommendedAction: `If feasible, switch to ${profile.commuteMethod === 'bicycle' ? 'bicycling' : 'public transport'} for today.`,
      priority: 'medium',
      environmentalContext: `Current AQI ${aq.aqi}.`,
    });
  }

  if (hasVulnerableHousehold(profile)) {
    base.recommendations.push({
      id: 'vulnerable-1',
      title: 'Protect vulnerable household members',
      category: 'family',
      description: 'Keep children, elderly members, or people with respiratory or heart conditions from unnecessary outdoor exposure.',
      reason: 'The household profile includes vulnerable members.',
      recommendedAction: 'Prefer filtered indoor rooms, limit outdoor errands, and seek medical advice if symptoms develop.',
      priority: 'high',
      environmentalContext: `Current AQI ${aq.aqi} (${aq.severity}).`,
    });
  }

  return base as RecommendationsResponse;
}

function applySafetySafeguards(
  aq: AirQualityData,
  profile: UserProfile | undefined,
  modelResult: RecommendationsResponse,
): RecommendationsResponse {
  const safety = assessAirQualitySafety(aq);

  if (safety.insufficientData) {
    return deterministicFallback(aq, profile);
  }

  if (safety.level !== 'high' && safety.level !== 'critical') {
    return modelResult;
  }

  const unsafeOutdoor = modelResult.recommendations.filter((recommendation) =>
    recommendation.category === 'outdoor' &&
    /generally safe|safe for|proceed with outdoor|normal activities are fine/i.test(
      `${recommendation.title} ${recommendation.description} ${recommendation.recommendedAction}`
    )
  );
  const safeFallback = deterministicFallback(aq, profile);

  return {
    ...modelResult,
    answer:
      unsafeOutdoor.length > 0
        ? 'Exposure-reduction actions are recommended. Avoid high-risk outdoor activity under this reading.'
        : modelResult.answer,
    recommendations: [
      ...modelResult.recommendations.filter((recommendation) => !unsafeOutdoor.includes(recommendation)),
      ...safeFallback.recommendations,
    ],
    limitations:
      `${modelResult.limitations ?? ''}${modelResult.limitations ? ' ' : ''}` +
      `${safety.category} conditions require conservative exposure reduction.`,
  };
}

/**
 * Generates personalized recommendations using the AI provider.
 * Falls back to deterministic recommendations when AI fails or response validation fails.
 */
export async function generateRecommendations(
  question: string,
  aq: AirQualityData,
  profile?: UserProfile,
  conversationHistory: Array<{ sender: 'user' | 'assistant'; text: string }> = [],
): Promise<RecommendationsResponse> {
  const fallback = deterministicFallback(aq, profile);

  try {
    const aiResult = await generateAIResponse({
      question,
      airQuality: aq,
      profile,
      conversationHistory,
    });

    // If the AI text is structured JSON matching RecommendationsResponseSchema, use it directly.
    try {
      const parsed = JSON.parse(aiResult.text);
      const validated = RecommendationsResponseSchema.safeParse(parsed);
      if (validated.success) {
        return applySafetySafeguards(aq, profile, {
          ...validated.data,
          suggestedFollowUps: validated.data.suggestedFollowUps ?? aiResult.suggestedFollowUps,
        });
      }
    } catch {
      // Normal prose response from generateAIResponse — wrap with grounded deterministic cards.
    }

    if (aiResult.text && aiResult.text.trim().length > 0) {
      return applySafetySafeguards(aq, profile, {
        answer: aiResult.text,
        recommendations: fallback.recommendations,
        dataFreshness: fallback.dataFreshness,
        limitations: fallback.limitations,
        suggestedFollowUps: aiResult.suggestedFollowUps,
      });
    }
  } catch (e) {
    console.warn('AI recommendation generation error:', e);
  }
  return fallback;
}
