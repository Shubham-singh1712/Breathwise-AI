'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AIChatMessage, AirQualityData, Recommendation, PollutantDetail } from '@/lib/types';
import { MessageBubble } from './MessageBubble';
import { useProfile } from '../profile/ProfileContext';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  MapPin,
  Loader2
} from 'lucide-react';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

interface AssistantSectionProps {
  airQuality: AirQualityData;
  stationContext?: CpcbStationObservation | null;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

function stationPollutant(
  station: CpcbStationObservation,
  code: string,
  name: string,
  unit: string,
  whoStandard24h: number
): PollutantDetail {
  const measurement = station.pollutantMeasurements[code];
  const value = measurement?.avg ?? null;
  return {
    code: code === 'OZONE' ? 'o3' : code === 'PM2.5' ? 'pm25' : code === 'PM10' ? 'pm10' : code.toLowerCase(),
    name,
    value,
    unit: measurement?.unit || unit,
    whoStandard24h,
    healthImpact: value === null
      ? 'Sensor or pollutant reading unavailable.'
      : 'CPCB station observation; health context should use the applicable AQI category.',
    sources: [],
    status: value === null ? 'unavailable' : 'safe',
  };
}

export function AssistantSection({
  airQuality,
  stationContext,
  initialPrompt,
  onClearInitialPrompt,
}: AssistantSectionProps) {
  const { profile } = useProfile();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);

  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      text: `Hello! I am your **AirIndx Environmental Intelligence Assistant**. I synthesize real-time atmospheric measurements from **${airQuality.locationName}** (AQI: ${airQuality.aqi}, ${airQuality.severity}) with your personal lifestyle preferences to offer grounded, actionable harm reduction.\n\nAsk me anything about safe exercise windows, low-emission commutes, micro-ventilation hours, or mask efficacy.`,
      suggestedFollowUps: [
        'Is it safe for me to exercise outdoors today?',
        'What is the cleanest way for me to commute today?',
        'When is the safest time to ventilate my home?',
        'Do houseplants actually remove PM2.5 from indoor air?',
      ],
    },
  ]);

  const [inputQuestion, setInputQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const MAX_CHARS = 500;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleClearHistory = useCallback(() => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        text: `Conversation reset. Active telemetry for **${airQuality.locationName}**: AQI **${airQuality.aqi} (${airQuality.severity})**. What would you like to plan or verify?`,
        suggestedFollowUps: [
          'Is it safe to run outdoors today?',
          'How should I commute to minimize pollution exposure?',
          'What is the best way to ventilate my house?',
        ],
      },
    ]);
    setRecommendations([]);
  }, [airQuality]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        handleClearHistory();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClearHistory]);

  const handleSendMessage = useCallback(async (textToSend?: string) => {
    const question = (textToSend || inputQuestion).trim();
    if (!question || isLoading) return;

    setInputQuestion('');
    setErrorMessage(null);

    const userMessage: AIChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toISOString(),
      text: question,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const contextAirQuality: AirQualityData = stationContext
        ? {
            ...airQuality,
            locationName: stationContext.city,
            activeScale: 'in_cpcb',
            aqi: stationContext.aqiValue ?? airQuality.aqi,
            severity: (stationContext.aqiCategory as AirQualityData['severity']) ?? airQuality.severity,
            dominantPollutant: stationContext.dominantPollutant ?? airQuality.dominantPollutant,
            observationTimestamp: stationContext.observationTimestamp,
            timestamp: stationContext.observationTimestamp,
            freshness:
              stationContext.freshnessStatus === 'live'
                ? { isStale: false, minutesOld: 0, label: 'Live CPCB station observation' }
                : {
                    isStale: ['delayed', 'stale'].includes(stationContext.freshnessStatus),
                    minutesOld: 999,
                    label: `${stationContext.freshnessStatus} CPCB station observation`,
                  },
            scales: {
              ...airQuality.scales,
              in_cpcb: {
                ...airQuality.scales.in_cpcb,
                value: stationContext.aqiValue ?? airQuality.scales.in_cpcb.value,
                category: stationContext.aqiCategory ?? airQuality.scales.in_cpcb.category,
              },
            },
            pollutants: {
              pm25: stationPollutant(stationContext, 'PM2.5', 'Fine Particulates (PM2.5)', 'µg/m³', 15),
              pm10: stationPollutant(stationContext, 'PM10', 'Coarse Particulates (PM10)', 'µg/m³', 45),
              no2: stationPollutant(stationContext, 'NO2', 'Nitrogen Dioxide (NO2)', 'µg/m³', 25),
              o3: stationPollutant(stationContext, 'OZONE', 'Ground-level Ozone (O3)', 'µg/m³', 100),
              so2: stationPollutant(stationContext, 'SO2', 'Sulfur Dioxide (SO2)', 'µg/m³', 40),
              co: stationPollutant(stationContext, 'CO', 'Carbon Monoxide (CO)', 'mg/m³', 4),
            },
            coordinates: {
              lat: stationContext.latitude,
              lng: stationContext.longitude,
            },
            dataSource: {
              type: 'live',
              provider: stationContext.provider,
              details:
                `Verified CPCB station: ${stationContext.stationName}. ` +
                `Observation: ${stationContext.observationTimestamp}. ` +
                `Retrieval: ${stationContext.retrievalTimestamp}. ` +
                `${stationContext.measurementType}.`,
              cacheStatus: stationContext.freshnessStatus === 'live' ? 'fresh' : 'cached',
            },
          }
        : airQuality;
      const conversationHistory = messages
        .filter((msg) => msg.id !== 'welcome-1')
        .slice(-10)
        .map((msg) => ({ sender: msg.sender, text: msg.text.slice(0, 1000) }));
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, airQuality: contextAirQuality, profile, conversationHistory }),
      });

      if (!res.ok) {
        throw new Error('Recommendations API returned an error');
      }

      const json = await res.json();
      if (json.data) {
        const { answer, recommendations: recs, suggestedFollowUps } = json.data;
        const assistantMsg: AIChatMessage = {
          id: `asst-${Date.now()}`,
          sender: 'assistant',
          timestamp: new Date().toISOString(),
          text: answer,
          suggestedFollowUps,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        if (Array.isArray(recs)) {
          setRecommendations(recs);
        }
      } else {
        throw new Error('Invalid response structure');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach Recommendations API';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [inputQuestion, isLoading, airQuality, profile, stationContext, messages]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void handleSendMessage(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, handleSendMessage, onClearInitialPrompt, stationContext]);

  const quickPrompts = [
    { label: 'Outdoor Exercise Safety', prompt: 'Is it safe for me to go for a jog or walk outdoors today?' },
    { label: 'Commute Optimization', prompt: 'What is the safest and lowest-emission commute strategy for me today?' },
    { label: 'Micro-Ventilation Timing', prompt: 'When is the optimal time to open windows without letting smog in?' },
    { label: 'Houseplants Fact-Check', prompt: 'Do houseplants really clean PM2.5 and winter smog from indoor air?' },
    { label: 'Protecting Vulnerable Family', prompt: 'How should I protect children and family members with respiratory vulnerability today?' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300 text-white">
      {/* Header Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-sans text-white">
              AI Environmental Assistant
            </h1>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
              <span className="flex items-center gap-1 font-medium text-blue-400">
                <MapPin className="w-3 h-3" /> {airQuality.locationName}
              </span>
              <span>•</span>
              <span>AQI {airQuality.aqi} ({airQuality.severity})</span>
              <span>•</span>
              <span>Inversion: {airQuality.weather.inversionRisk}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearHistory}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 text-xs text-slate-400 hover:text-white hover:bg-white/5 transition"
          title="Clear chat history (Ctrl+K)"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset Chat</span>
        </button>
      </div>

      {/* Message Stream */}
      <div className="bg-[#0a0f26]/80 border border-white/10 rounded-3xl p-4 sm:p-6 shadow-2xl min-h-[420px] max-h-[62vh] overflow-y-auto space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-blue-400 p-3 rounded-2xl bg-blue-950/40 border border-blue-500/20 w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Consulting atmospheric models and lifestyle factors...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Generated Recommendations Drawer if present */}
      {recommendations.length > 0 && (
        <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-5 shadow-2xl space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white font-sans">
              Personalized Recommendations Derived from Consultation
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl border border-white/10 bg-[#121c40]/80 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{rec.title}</span>
                  <span className="text-[10px] uppercase font-bold text-blue-400">
                    {rec.priority}
                  </span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  {rec.description}
                </p>
                {rec.recommendedAction && (
                  <div className="text-[11px] text-blue-300 font-medium pt-1">
                    Action: {rec.recommendedAction}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error state if any */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* Input Area */}
      <div className="bg-[#0e1633]/90 border border-white/10 rounded-3xl p-3 sm:p-4 shadow-2xl space-y-3">
        {/* Quick Topic Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Quick Topics:
          </span>
          {quickPrompts.map((qp) => (
            <button
              key={qp.label}
              type="button"
              className="px-3 py-1 rounded-full bg-[#121c40] hover:bg-blue-600/30 text-slate-300 hover:text-white text-[11px] font-medium transition whitespace-nowrap border border-white/10"
              onClick={() => void handleSendMessage(qp.prompt)}
            >
              {qp.label}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            className="flex-1 px-4 py-3 rounded-2xl border border-white/10 bg-[#121c40] text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Ask about outdoor runs, commuting cleanly, air purifiers, or safe ventilation..."
            value={inputQuestion}
            maxLength={MAX_CHARS}
            onChange={(e) => setInputQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSendMessage();
              }
            }}
          />
          <button
            type="button"
            disabled={isLoading || !inputQuestion.trim()}
            onClick={() => void handleSendMessage()}
            className="p-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-blue-500/30"
            aria-label="Send query"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 font-mono">
          <span>Non-diagnostic environmental risk guidance • Informed by WHO & CPCB benchmarks</span>
          <span>{inputQuestion.length}/{MAX_CHARS}</span>
        </div>
      </div>
    </div>
  );
}
