'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AIChatMessage, AirQualityData } from '@/lib/types';
import { MessageBubble } from './MessageBubble';
import { useProfile } from '../profile/ProfileContext';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Trash2, 
  AlertCircle, 
  ShieldCheck, 
  MapPin, 
  Activity, 
  Info 
} from 'lucide-react';

interface AssistantSectionProps {
  airQuality: AirQualityData;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

export function AssistantSection({
  airQuality,
  initialPrompt,
  onClearInitialPrompt,
}: AssistantSectionProps) {
  const { profile } = useProfile();
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      text: `Hello! I am your **Urban Air Quality & Smog Assistant**. I synthesize real-time atmospheric measurements from **${airQuality.locationName}** (AQI: ${airQuality.aqi}, ${airQuality.severity}) with your personal lifestyle profile to provide scientifically grounded harm reduction strategies.\n\nAsk me anything about safe exercise windows, commute alternatives, indoor micro-ventilation, N95 mask sealing, or protecting children and vulnerable family members.`,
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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle auto-trigger if initialPrompt was passed from Dashboard
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSendMessage(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt]);

  const handleSendMessage = async (textToSend?: string) => {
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
      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          locationName: airQuality.locationName,
          currentAqi: airQuality.aqi,
          dominantPollutant: airQuality.dominantPollutant,
          airQuality,
          profile,
          conversationHistory: messages.slice(-4).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error('Assistant API returned an error');
      }

      const json = await res.json();
      if (json.data) {
        const assistantMsg: AIChatMessage = {
          id: `asst-${Date.now()}`,
          sender: 'assistant',
          timestamp: new Date().toISOString(),
          text: json.data.text,
          reasoningSteps: json.data.reasoningSteps,
          dataContextUsed: json.data.dataContextUsed,
          suggestedFollowUps: json.data.suggestedFollowUps,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error('Invalid response structure');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach AI Assistant';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        text: `Conversation reset. Current telemetry for **${airQuality.locationName}**: AQI **${airQuality.aqi} (${airQuality.severity})**. What would you like to plan or verify?`,
        suggestedFollowUps: [
          'Is it safe to run outdoors today?',
          'How should I commute to minimize pollution exposure?',
          'What is the best way to ventilate my house?',
        ],
      },
    ]);
  };

  const quickPrompts = [
    { label: 'Outdoor Exercise Safety', prompt: 'Is it safe for me to go for a jog or walk outdoors today?' },
    { label: 'Commute Optimization', prompt: 'What is the safest and lowest-emission commute strategy for me today?' },
    { label: 'Micro-Ventilation Timing', prompt: 'When is the optimal time to open windows without letting smog in?' },
    { label: 'Houseplants Fact-Check', prompt: 'Do houseplants really clean PM2.5 and winter smog from indoor air?' },
    { label: 'Protecting Children & Elderly', prompt: 'How should I protect children and family members with respiratory vulnerability today?' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in duration-300">
      {/* Context Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
              AI Air Quality Assistant
            </div>
            <div className="text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
              <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <MapPin className="w-3 h-3" /> {airQuality.locationName}
              </span>
              <span>•</span>
              <span>AQI {airQuality.aqi} ({airQuality.severity})</span>
              <span>•</span>
              <span>Inversion: {airQuality.weather.inversionRisk}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClearHistory}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            title="Clear chat history"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-zinc-400 font-medium shrink-0 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Topics:
        </span>
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendMessage(qp.prompt)}
            className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 text-zinc-700 dark:text-zinc-300 transition whitespace-nowrap shadow-xs"
          >
            {qp.label}
          </button>
        ))}
      </div>

      {/* Messages Scroll Area */}
      <div className="bg-zinc-50/50 dark:bg-zinc-950/40 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 min-h-[420px] max-h-[600px] overflow-y-auto space-y-5">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onSelectFollowUp={(prompt) => handleSendMessage(prompt)}
          />
        ))}

        {isLoading && (
          <div className="flex items-center gap-3 text-zinc-500 text-xs py-2 pl-2 animate-pulse">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <span>Evaluating atmospheric dispersion and cross-referencing lifestyle profile...</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}. Please retry or select another topic chip.</span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-2 shadow-sm focus-within:ring-2 focus-within:ring-emerald-500"
      >
        <input
          type="text"
          value={inputQuestion}
          onChange={(e) => setInputQuestion(e.target.value)}
          placeholder={`Ask about smog in ${airQuality.locationName}, exercise safety, commuting, or indoor ventilation...`}
          disabled={isLoading}
          className="flex-1 px-3 py-2 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
        />

        <button
          type="submit"
          disabled={!inputQuestion.trim() || isLoading}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-semibold text-xs transition shadow-sm shrink-0"
        >
          <span>Ask</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      <div className="flex items-center justify-between text-[11px] text-zinc-400 px-2">
        <span>Grounded in verified WHO/EPA thresholds and live meteorological telemetry.</span>
        <span>Never fabricates measurements.</span>
      </div>
    </div>
  );
}

