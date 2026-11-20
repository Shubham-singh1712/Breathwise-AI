import { NextRequest, NextResponse } from 'next/server';
import { ChatMessageRequestSchema } from '@/lib/schemas';
import { generateAIResponse } from '@/lib/services/aiService';
import { AirQualityData, UserProfile } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = ChatMessageRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid message request payload', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { question, profile, conversationHistory } = parseResult.data;

    // Optional synthesized air quality context passed by client
    const airQualityContext = (body.airQuality as AirQualityData) || undefined;
    const userProfileContext = (profile as UserProfile) || undefined;

    const response = await generateAIResponse({
      question,
      airQuality: airQualityContext,
      profile: userProfileContext,
      conversationHistory,
    });

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { error: 'AI Assistant processing failed', message: msg },
      { status: 500 }
    );
  }
}

