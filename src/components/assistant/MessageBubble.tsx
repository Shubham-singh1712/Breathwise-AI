'use client';

import React, { useState } from 'react';
import { AIChatMessage } from '@/lib/types';
import { Bot, User, ChevronDown, ChevronUp, Cpu, Database, Sparkles } from 'lucide-react';

interface MessageBubbleProps {
  message: AIChatMessage;
  onSelectFollowUp?: (prompt: string) => void;
}

export function MessageBubble({ message, onSelectFollowUp }: MessageBubbleProps) {
  const [showReasoning, setShowReasoning] = useState(false);
  const isAssistant = message.sender === 'assistant';

  return (
    <div className={`flex gap-3 sm:gap-4 ${isAssistant ? 'justify-start' : 'justify-end'} animate-in fade-in duration-200`}>
      {isAssistant && (
        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div className={`max-w-2xl space-y-2.5 ${isAssistant ? 'w-full' : ''}`}>
        {/* Main Message Bubble */}
        <div
          className={`rounded-2xl p-4 sm:p-5 shadow-sm text-sm leading-relaxed ${
            isAssistant
              ? 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100'
              : 'bg-emerald-600 text-white ml-auto'
          }`}
        >
          {/* Format markdown-like bold and line breaks */}
          <div className="space-y-2 whitespace-pre-wrap">
            {message.text.split('\n\n').map((paragraph, idx) => (
              <p key={idx} className="leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Assistant Context & Reasoning Disclosure Area */}
          {isAssistant && message.reasoningSteps && message.reasoningSteps.length > 0 && (
            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
              <button
                type="button"
                onClick={() => setShowReasoning(!showReasoning)}
                className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{showReasoning ? 'Hide Reasoning & Atmospheric Logic' : 'Inspect Reasoning & Telemetry Basis'}</span>
                {showReasoning ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showReasoning && (
                <div className="mt-2.5 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 space-y-2 animate-in slide-in-from-top-1">
                  <div className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                    <Database className="w-3 h-3 text-emerald-600" />
                    Telemetric Reasoning Chain
                  </div>
                  <ol className="list-decimal pl-4 space-y-1 text-zinc-600 dark:text-zinc-400">
                    {message.reasoningSteps.map((step, sIdx) => (
                      <li key={sIdx} className="leading-normal">{step}</li>
                    ))}
                  </ol>

                  {message.dataContextUsed && (
                    <div className="mt-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 text-[11px] text-zinc-500">
                      <strong>Context Grounding:</strong> {message.dataContextUsed.location} • AQI {message.dataContextUsed.aqi} • Dominant: {message.dataContextUsed.dominantPollutant}
                      {message.dataContextUsed.profileContextApplied.length > 0 && (
                        <span> • Profile factors: {message.dataContextUsed.profileContextApplied.join('; ')}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Suggested Follow-ups */}
        {isAssistant && message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1 pl-1">
            {message.suggestedFollowUps.map((prompt, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => onSelectFollowUp?.(prompt)}
                className="text-xs px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 transition flex items-center gap-1 text-left"
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{prompt}</span>
              </button>
            ))}
          </div>
        )}

        <div className={`text-[10px] text-zinc-400 px-1 ${isAssistant ? 'text-left' : 'text-right'}`}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      {!isAssistant && (
        <div className="w-8 h-8 rounded-xl bg-zinc-700 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}

