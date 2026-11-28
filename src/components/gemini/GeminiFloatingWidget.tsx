import React, { useState } from 'react';
import { Sparkles, Mic, MessageSquare, Bot, X } from 'lucide-react';
import { AssistantRole } from '../../services/gemini';

interface GeminiFloatingWidgetProps {
  onOpenChat: (role?: AssistantRole) => void;
  onOpenTranscriber: () => void;
}

export function GeminiFloatingWidget({
  onOpenChat,
  onOpenTranscriber,
}: GeminiFloatingWidgetProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="fixed bottom-20 right-3 sm:bottom-20 sm:right-6 z-40 flex flex-col items-end gap-2 no-print">
      {/* Expanded Quick Options Menu */}
      {isMenuOpen && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 w-64 max-w-[calc(100vw-24px)] space-y-1.5 animate-in fade-in slide-in-from-bottom-3 duration-150">
          <div className="px-2 py-1 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Gemini AI Suite
            </span>
            <button
              onClick={() => setIsMenuOpen(false)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => {
              setIsMenuOpen(false);
              onOpenChat('hospital_info');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer group bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200/50 dark:border-teal-800/40"
          >
            <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-teal-900 dark:text-teal-200 leading-tight">
                Hospital Help Desk AI
              </p>
              <p className="text-[10px] text-teal-700 dark:text-teal-400">Ask timings, doctors, fees & tests</p>
            </div>
          </button>

          <button
            onClick={() => {
              setIsMenuOpen(false);
              onOpenChat('clinical_consult');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer group"
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight">
                Clinical Medical AI
              </p>
              <p className="text-[10px] text-slate-400">Differential diagnosis & dosing</p>
            </div>
          </button>

          <button
            onClick={() => {
              setIsMenuOpen(false);
              onOpenTranscriber();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer group"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Mic className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight">
                Audio Transcription
              </p>
              <p className="text-[10px] text-slate-400">Voice dictation & notes</p>
            </div>
          </button>
        </div>
      )}

      {/* Main Trigger Button */}
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className="relative group bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white p-3.5 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-200 hover:scale-105 flex items-center justify-center cursor-pointer border border-white/20"
        title="Gemini AI & Voice Dictation"
      >
        <Sparkles className="w-6 h-6 text-teal-200 group-hover:rotate-12 transition-transform" />
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white"></span>
        </span>
      </button>
    </div>
  );
}
