import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Trash2,
  Download,
  Copy,
  Check,
  RotateCcw,
  Bot,
  User,
  Stethoscope,
  Activity,
  Pill,
  FlaskConical,
  Heart,
  Building,
  ChevronDown,
  Maximize2,
  Minimize2,
  X,
  AlertCircle,
  HelpCircle,
  Cpu,
  Brain,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  GeminiService,
  ChatMessage,
  AssistantRole,
  GeminiModel,
  ReasoningLevel,
  ROLE_PRESETS,
  buildHospitalAwareSystemInstruction,
  buildOfflineHospitalResponse,
} from '../../services/gemini';
import { useAudioRecorder } from '../../hooks/useAudioRecorder';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

interface GeminiChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: AssistantRole;
  initialPrompt?: string;
  onInsertText?: (text: string) => void;
}

const CLINICAL_ROLES: AssistantRole[] = [
  'clinical_consult',
  'opd_triage',
  'pharmacy_advisor',
  'lab_consultant',
];

function getDefaultReasoningForRole(role: AssistantRole): ReasoningLevel {
  return CLINICAL_ROLES.includes(role) ? 'HIGH' : 'MEDIUM';
}

export function GeminiChatbotModal({
  isOpen,
  onClose,
  initialRole = 'hospital_info',
  initialPrompt = '',
  onInsertText,
}: GeminiChatbotModalProps) {
  const [selectedRole, setSelectedRole] = useState<AssistantRole>(initialRole);
  const [selectedModel, setSelectedModel] = useState<GeminiModel>('gemini-4-hydrogen');
  const [thinkingLevel, setThinkingLevel] = useState<ReasoningLevel>(() =>
    getDefaultReasoningForRole(initialRole)
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('ahc_gemini_chat_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (m): m is ChatMessage =>
              Boolean(
                m &&
                  typeof m === 'object' &&
                  typeof m.id === 'string' &&
                  (m.role === 'user' || m.role === 'model') &&
                  typeof m.content === 'string' &&
                  m.content.trim().length > 0
              )
          );
        }
      } catch {
        return [];
      }
    }
    return [];
  });

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [showRoleSelector, setShowRoleSelector] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastAutoSentPromptRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const {
    isRecording,
    duration,
    startRecording,
    stopRecording,
    reset: resetAudio,
    error: micError,
  } = useAudioRecorder();

  const stopVoicePlayback = () => {
    if (playbackAudioRef.current) {
      try {
        playbackAudioRef.current.pause();
        playbackAudioRef.current.src = '';
      } catch {
        // ignore
      }
      playbackAudioRef.current = null;
    }
    if (playbackObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(playbackObjectUrlRef.current);
      } catch {
        // ignore
      }
      playbackObjectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  };

  // Save capped chat history to local storage
  useEffect(() => {
    const trimmedHistory = messages.slice(-40);
    localStorage.setItem('ahc_gemini_chat_history', JSON.stringify(trimmedHistory));
  }, [messages]);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handle modal open/close lifecycle cleanly
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => textareaRef.current?.focus(), 100);
    } else {
      lastAutoSentPromptRef.current = null;
      setErrorMessage(null);
      stopVoicePlayback();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      requestIdRef.current++;
      setIsLoading(false);
    }
  }, [isOpen]);

  // Auto-scroll when messages or loading state update while open
  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (initialRole) {
      setSelectedRole(initialRole);
      setThinkingLevel(getDefaultReasoningForRole(initialRole));
    }
  }, [initialRole]);

  const currentPreset = ROLE_PRESETS[selectedRole] || ROLE_PRESETS.clinical_consult;

  const speakMessage = async (msgId: string, rawText: string) => {
    if (speakingMessageId === msgId) {
      stopVoicePlayback();
      return;
    }

    stopVoicePlayback();
    const cleanText = rawText
      .replace(/[#*_`>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1800);
    if (!cleanText) return;

    setSpeakingMessageId(msgId);

    const offlineNow = !isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false);
    if (!offlineNow) {
      try {
        const tts = await GeminiService.synthesizeSpeech({
          text: cleanText,
          voiceName: 'Kore',
        });
        if (tts.audioBase64) {
          const binaryString = window.atob(tts.audioBase64);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: tts.mimeType || 'audio/wav' });
          const objectUrl = URL.createObjectURL(blob);
          playbackObjectUrlRef.current = objectUrl;

          const audio = new Audio(objectUrl);
          playbackAudioRef.current = audio;
          audio.onended = () => stopVoicePlayback();
          audio.onerror = () => stopVoicePlayback();
          await audio.play();
          return;
        }
      } catch {
        // Fallback gracefully to browser SpeechSynthesis if available
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.0;
        utterance.onend = () => setSpeakingMessageId(null);
        utterance.onerror = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // ignore
      }
    }

    setSpeakingMessageId(null);
  };

  const handleSendMessage = async (
    textToSend?: string,
    opts?: {
      roleOverride?: AssistantRole;
      thinkingOverride?: ReasoningLevel;
      speakReply?: boolean;
      historyOverride?: ChatMessage[];
      force?: boolean;
    }
  ) => {
    const query = (textToSend !== undefined ? textToSend : inputPrompt).trim();
    if (!query) return;
    if (isLoading && !opts?.force) return;

    const activeRole = opts?.roleOverride || selectedRole;
    const activeThinking = opts?.thinkingOverride || thinkingLevel;

    setErrorMessage(null);
    setInputPrompt('');

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const currentRequestId = ++requestIdRef.current;

    const baseHistory = opts?.historyOverride ?? messagesRef.current;
    // Strip trailing unanswered user prompts or prior error placeholders before sending
    const cleanedBase = [...baseHistory];
    while (
      cleanedBase.length > 0 &&
      (cleanedBase[cleanedBase.length - 1].role === 'user' ||
        cleanedBase[cleanedBase.length - 1].id.startsWith('err-'))
    ) {
      cleanedBase.pop();
    }

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...cleanedBase, userMsg];
    messagesRef.current = newHistory;
    setMessages(newHistory);

    const offlineNow = !isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false);
    if (offlineNow) {
      const offlineReply = buildOfflineHospitalResponse(query, activeRole);
      const offlineMsg: ChatMessage = {
        id: `offline-${Date.now()}`,
        role: 'model',
        content: offlineReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'offline-directory',
      };
      const nextHistory = [...newHistory, offlineMsg];
      messagesRef.current = nextHistory;
      setMessages(nextHistory);
      abortControllerRef.current = null;
      setIsLoading(false);
      if ((opts?.speakReply || autoSpeak) && offlineReply) {
        void speakMessage(offlineMsg.id, offlineReply);
      }
      return;
    }

    setIsLoading(true);

    try {
      const chatPayload = newHistory
        .filter((m) => !m.id.startsWith('err-') && m.content.trim().length > 0)
        .slice(-24)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await GeminiService.sendChatMessage({
        messages: chatPayload,
        systemInstruction: buildHospitalAwareSystemInstruction(activeRole),
        model: selectedModel,
        thinkingLevel: activeThinking,
        signal: controller.signal,
      });

      if (requestIdRef.current !== currentRequestId) return;

      const aiMsg: ChatMessage = {
        id: `gem-${Date.now()}`,
        role: 'model',
        content: res.reply || 'No response generated.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: res.model,
        thinkingLevelUsed: res.thinkingLevel || activeThinking,
      };

      const nextHistory = [...newHistory, aiMsg];
      messagesRef.current = nextHistory;
      setMessages(nextHistory);

      if ((opts?.speakReply || autoSpeak) && res.reply) {
        void speakMessage(aiMsg.id, res.reply);
      }
    } catch (err: any) {
      if (err?.name === 'CallerAbortError' || requestIdRef.current !== currentRequestId) return;
      console.error('Chat error:', err);
      const errText = err?.message || 'Failed to communicate with Gemini AI.';
      setErrorMessage(errText);
      const errorReplyMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        content: `Unable to get an AI response: ${errText}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const nextHistory = [...newHistory, errorReplyMsg];
      messagesRef.current = nextHistory;
      setMessages(nextHistory);
    } finally {
      if (requestIdRef.current === currentRequestId) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  };

  // Automatically submit initialPrompt when modal opens from a quick question or Clinical Consult button
  useEffect(() => {
    const trimmed = (initialPrompt || '').trim();
    if (isOpen && trimmed && lastAutoSentPromptRef.current !== trimmed) {
      lastAutoSentPromptRef.current = trimmed;
      const roleToUse = initialRole || selectedRole;
      const levelToUse = getDefaultReasoningForRole(roleToUse);
      setSelectedRole(roleToUse);
      setThinkingLevel(levelToUse);
      void handleSendMessage(trimmed, {
        roleOverride: roleToUse,
        thinkingOverride: levelToUse,
        force: true,
      });
    }
  }, [isOpen, initialPrompt, initialRole]);

  // Voice recording toggle via useAudioRecorder + auto-send voice query to AI
  const handleToggleVoiceInput = async () => {
    if (isRecording) {
      try {
        setIsTranscribing(true);
        const { base64, mimeType } = await stopRecording();

        const result = await GeminiService.transcribeAudio({
          audioBase64: base64,
          mimeType,
          prompt:
            'Transcribe this spoken healthcare or hospital question accurately in English or Urdu. Return only the spoken words.',
        });

        const transcript = (result.transcription || '').trim();
        if (transcript) {
          const combined = inputPrompt.trim() ? `${inputPrompt.trim()} ${transcript}` : transcript;
          setInputPrompt('');
          await handleSendMessage(combined, { speakReply: autoSpeak });
        } else {
          setErrorMessage('No clear speech was recognized in the recording. Please speak closer to the microphone and try again.');
        }
      } catch (err: any) {
        console.error('Voice transcription error:', err);
        setErrorMessage(err.message || 'Failed to transcribe voice audio.');
      } finally {
        setIsTranscribing(false);
        resetAudio();
      }
    } else {
      if (!isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        setErrorMessage(
          'Voice dictation (Gemini 3.5 Transcribe) requires an internet connection. Type your question below to search the offline Hospital Directory.'
        );
        return;
      }
      stopVoicePlayback();
      setErrorMessage(null);
      await startRecording();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    requestIdRef.current++;
    setIsLoading(false);
    messagesRef.current = [];
    setMessages([]);
    setErrorMessage(null);
    localStorage.removeItem('ahc_gemini_chat_history');
  };

  const handleExportTranscript = () => {
    if (messages.length === 0) return;
    const content = messages
      .map(
        (m) =>
          `[${m.timestamp}] ${m.role === 'user' ? 'YOU' : `GEMINI AI (${m.modelUsed || selectedModel})`}:\n${m.content}\n`
      )
      .join('\n----------------------------------------\n\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AHC_Gemini_Chat_${selectedRole}_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const getRoleIcon = (roleId: AssistantRole) => {
    switch (roleId) {
      case 'hospital_info':
        return <Building className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />;
      case 'clinical_consult':
        return <Stethoscope className="w-4 h-4 text-teal-600" />;
      case 'opd_triage':
        return <Activity className="w-4 h-4 text-emerald-600" />;
      case 'pharmacy_advisor':
        return <Pill className="w-4 h-4 text-indigo-600" />;
      case 'lab_consultant':
        return <FlaskConical className="w-4 h-4 text-purple-600" />;
      case 'patient_guide':
        return <Heart className="w-4 h-4 text-rose-600" />;
      case 'hospital_admin':
        return <Building className="w-4 h-4 text-amber-600" />;
      default:
        return <Sparkles className="w-4 h-4 text-teal-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden transition-all duration-200 ${
          isMaximized ? 'w-full h-full max-w-none' : 'w-full max-w-4xl h-[90vh] max-h-[820px]'
        }`}
      >
        {/* Top Header Bar */}
        <div className="bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-800 text-white px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-teal-100 shadow-inner shrink-0">
              <Sparkles className="w-4 h-4 text-teal-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base leading-tight tracking-tight text-white truncate">
                  {selectedRole === 'hospital_info'
                    ? 'AHC Cloud Hospital Help Desk'
                    : 'AHC Cloud Medical AI'}
                </h3>
                {!isOnline ? (
                  <span className="text-[10px] bg-amber-500/25 text-amber-100 font-bold px-2 py-0.5 rounded-md border border-amber-300/40 inline-flex items-center gap-1 shrink-0">
                    <WifiOff className="w-3 h-3" />
                    Offline Directory
                  </span>
                ) : (
                  <span className="text-[10px] bg-white/10 text-teal-100 font-mono px-2 py-0.5 rounded-md border border-white/15 hidden md:inline-block shrink-0">
                    Gemini 4 Hydrogen
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-teal-100/80 font-medium truncate">
                {!isOnline
                  ? 'Offline Mode • Local hospital directory, doctors, fees & pharmacy stock'
                  : selectedRole === 'hospital_info'
                  ? 'Ask about timings, doctors, fees & lab services'
                  : 'Clinical Reasoning & Consultation Hub'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {/* Model Switcher Dropdown */}
            <select
              value={selectedModel}
              onChange={(e) => {
                const nextModel = e.target.value as GeminiModel;
                setSelectedModel(nextModel);
                if (nextModel === 'gemini-3.1-flash-lite' && thinkingLevel === 'XHIGH') {
                  setThinkingLevel('HIGH');
                }
              }}
              className="bg-teal-900/60 hover:bg-teal-900 text-teal-100 border border-teal-500/40 rounded-xl px-2 py-1 text-[11px] sm:text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-white cursor-pointer transition-colors max-w-[125px] sm:max-w-none"
              title="Select Gemini Model"
            >
              <option value="gemini-4-hydrogen" className="bg-slate-800 text-white">
                gemini-4-hydrogen (Reasoning)
              </option>
              <option value="gemini-3.1-flash-lite" className="bg-slate-800 text-white">
                gemini-3.1-flash-lite (Fast)
              </option>
            </select>

            {/* Reasoning Depth Selector */}
            <div className="inline-flex items-center bg-teal-900/60 border border-teal-500/40 rounded-xl px-2 py-1 gap-1">
              <Brain className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <select
                value={thinkingLevel}
                onChange={(e) => {
                  const nextLevel = e.target.value as ReasoningLevel;
                  setThinkingLevel(nextLevel);
                  if (nextLevel === 'XHIGH' && selectedModel !== 'gemini-4-hydrogen') {
                    setSelectedModel('gemini-4-hydrogen');
                  }
                }}
                className="bg-transparent text-teal-100 text-[11px] sm:text-xs font-semibold focus:outline-none cursor-pointer"
                title="AI Reasoning Depth"
              >
                <option value="LOW" className="bg-slate-800 text-white">
                  Fast (Low)
                </option>
                <option value="MEDIUM" className="bg-slate-800 text-white">
                  Balanced
                </option>
                <option value="HIGH" className="bg-slate-800 text-white">
                  High Reason
                </option>
                <option value="XHIGH" className="bg-slate-800 text-white">
                  Deep Clinical (XHigh)
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next) stopVoicePlayback();
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-semibold ${
                autoSpeak
                  ? 'bg-emerald-500/30 text-white border border-emerald-300/40'
                  : 'hover:bg-white/15 text-teal-100'
              }`}
              title={autoSpeak ? 'Auto-Speak AI Replies: ON' : 'Auto-Speak AI Replies: OFF'}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden lg:inline">{autoSpeak ? 'Voice On' : 'Voice'}</span>
            </button>

            <button
              onClick={handleExportTranscript}
              disabled={messages.length === 0}
              className="p-1.5 hover:bg-white/15 rounded-lg text-teal-100 transition-colors disabled:opacity-40 cursor-pointer"
              title="Export Conversation (.txt)"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={handleClearHistory}
              disabled={messages.length === 0}
              className="p-1.5 hover:bg-white/15 rounded-lg text-teal-100 transition-colors disabled:opacity-40 cursor-pointer"
              title="New Chat / Clear History"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-1.5 hover:bg-white/15 rounded-lg text-teal-100 transition-colors hidden sm:block cursor-pointer"
              title={isMaximized ? 'Restore Size' : 'Maximize'}
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors cursor-pointer"
              title="Close Chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Role Presets Ribbon */}
        <div className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <div className="flex items-center gap-1.5 min-w-max">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Bot className="w-3.5 h-3.5" />
              AI Role:
            </span>
            {(Object.keys(ROLE_PRESETS) as AssistantRole[]).map((r) => {
              const preset = ROLE_PRESETS[r];
              const isSelected = selectedRole === r;
              return (
                <button
                  key={r}
                  onClick={() => {
                    setSelectedRole(r);
                    setThinkingLevel(getDefaultReasoningForRole(r));
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-600 border border-slate-200 dark:border-slate-600'
                  }`}
                >
                  {getRoleIcon(r)}
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowRoleSelector(!showRoleSelector)}
            className="text-[11px] text-teal-700 dark:text-teal-400 font-bold hover:underline shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Role Details
          </button>
        </div>

        {/* Collapsible Role Description & Guidelines */}
        {showRoleSelector && (
          <div className="bg-teal-50/70 dark:bg-teal-950/40 border-b border-teal-200/60 dark:border-teal-800/60 p-3 text-xs shrink-0 animate-in fade-in duration-150">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                  {getRoleIcon(selectedRole)}
                  <span>{currentPreset.name}</span>
                  <span className="text-[10px] bg-teal-200/80 dark:bg-teal-800 text-teal-900 dark:text-teal-100 px-2 py-0.5 rounded-full font-bold">
                    {currentPreset.badge}
                  </span>
                </p>
                <p className="text-teal-800 dark:text-teal-300 mt-1 leading-relaxed">
                  {currentPreset.description}
                </p>
                <p className="text-[11px] text-teal-700 dark:text-teal-400 mt-1 italic font-mono">
                  System Instruction: &quot;{currentPreset.systemInstruction}&quot;
                </p>
              </div>
              <button
                onClick={() => setShowRoleSelector(false)}
                className="text-teal-700 hover:text-teal-900 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Offline Mode Informational Banner */}
        {!isOnline && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-4 py-2 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 shrink-0">
            <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Offline Mode Active:</strong> Cached hospital timings, doctors, fees, pharmacy stock &amp; OPD queue counts are available locally. Full cloud AI reasoning resumes when online.
            </span>
          </div>
        )}

        {/* Scrollable Chat Conversation Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
              <div className="w-14 h-14 rounded-2xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3 shadow-inner">
                {getRoleIcon(selectedRole)}
              </div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-base">
                {currentPreset.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                {currentPreset.description} Multi-turn chat maintains your patient consultation context.
              </p>

              {/* Suggested Medical Prompts */}
              <div className="w-full mt-5 space-y-2 text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block text-center">
                  Suggested Prompts:
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {currentPreset.suggestedPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="text-xs bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-teal-300 rounded-xl p-2.5 text-slate-700 dark:text-slate-200 transition-all text-left shadow-2xs cursor-pointer flex items-center justify-between group"
                    >
                      <span className="line-clamp-2">{prompt}</span>
                      <Send className="w-3.5 h-3.5 text-teal-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((m, idx) => {
              const isUser = m.role === 'user';
              const isErrorBubble = !isUser && m.id.startsWith('err-');
              return (
                <div
                  key={`${m.id}-${idx}`}
                  className={`flex gap-3 items-start ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-xs ${
                      isUser
                        ? 'bg-teal-700 text-white'
                        : isErrorBubble
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                    }`}
                  >
                    {isUser ? (
                      <User className="w-4 h-4" />
                    ) : isErrorBubble ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-teal-700 text-white rounded-tr-xs'
                        : isErrorBubble
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800 rounded-tl-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-tl-xs'
                    }`}
                  >
                    {/* Message Header info */}
                    <div className="flex items-center justify-between gap-2 mb-1.5 opacity-80 text-[10px]">
                      <span className="font-semibold">
                        {isUser
                          ? 'You'
                          : isErrorBubble
                          ? 'AI Service Notice'
                          : m.modelUsed === 'offline-directory'
                          ? 'Offline Hospital Reference (Local Cache)'
                          : `Gemini AI (${m.modelUsed || selectedModel}${
                              m.thinkingLevelUsed ? ` • ${m.thinkingLevelUsed}` : ''
                            })`}
                      </span>
                      <span className="font-mono">{m.timestamp}</span>
                    </div>

                    {/* Message text content */}
                    <div className="whitespace-pre-wrap select-text font-normal">
                      {m.content}
                    </div>

                    {/* Retry button for inline error bubble */}
                    {isErrorBubble && idx > 0 && messages[idx - 1]?.role === 'user' && (
                      <div className="mt-2.5 pt-2 border-t border-rose-200/70 dark:border-rose-800/60 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const lastUserMsg = messages[idx - 1];
                            const priorHistory = messages.slice(0, idx - 1);
                            handleSendMessage(lastUserMsg.content, { historyOverride: priorHistory });
                          }}
                          className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Retry Question</span>
                        </button>
                      </div>
                    )}

                    {/* Bottom action icons for model messages */}
                    {!isUser && !isErrorBubble && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span className="font-mono text-[9px] text-teal-600 dark:text-teal-400 uppercase font-semibold">
                          {m.modelUsed === 'offline-directory' ? 'Offline Local Cache' : 'AHC Clinical Assist'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => speakMessage(m.id, m.content)}
                            className={`p-1 transition-colors flex items-center gap-0.5 cursor-pointer ${
                              speakingMessageId === m.id
                                ? 'text-teal-700 dark:text-teal-300 font-bold'
                                : 'hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                            title={speakingMessageId === m.id ? 'Stop speaking' : 'Listen to AI response'}
                          >
                            {speakingMessageId === m.id ? (
                              <>
                                <VolumeX className="w-3 h-3 text-rose-500" />
                                <span className="text-rose-500">Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                          {onInsertText && (
                            <button
                              onClick={() => onInsertText(m.content)}
                              className="hover:text-teal-700 dark:hover:text-teal-300 font-medium px-1 py-0.5 rounded transition-colors cursor-pointer"
                              title="Insert into current document/prescription"
                            >
                              Insert Note
                            </button>
                          )}
                          <button
                            onClick={() => handleCopy(m.id, m.content)}
                            className="p-1 hover:text-slate-700 dark:hover:text-slate-200 transition-colors flex items-center gap-0.5 cursor-pointer"
                            title="Copy response"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span className="text-emerald-500">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-3 items-start">
              <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 flex items-center justify-center shrink-0">
                <Brain className="w-4 h-4 animate-pulse text-teal-600" />
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-xs px-4 py-3 shadow-xs">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-teal-600 animate-bounce"></span>
                    <span
                      className="w-2 h-2 rounded-full bg-teal-600 animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    ></span>
                    <span
                      className="w-2 h-2 rounded-full bg-teal-600 animate-bounce"
                      style={{ animationDelay: '0.4s' }}
                    ></span>
                  </div>
                  <span className="font-medium">
                    {thinkingLevel === 'XHIGH'
                      ? `Deep clinical reasoning (${selectedModel})...`
                      : `Reasoning with ${selectedModel} (${thinkingLevel})...`}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error Alert Banner */}
        {(errorMessage || micError) && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-800 px-4 py-2 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="truncate sm:whitespace-normal">{errorMessage || micError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {errorMessage && messages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
                <button
                  type="button"
                  onClick={() => {
                    const lastUserMsg = messages[messages.length - 1];
                    const priorHistory = messages.slice(0, -1);
                    handleSendMessage(lastUserMsg.content, { historyOverride: priorHistory });
                  }}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  resetAudio();
                }}
                className="text-rose-700 hover:text-rose-900 font-bold text-[11px] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Audio Recording Live Status Ribbon */}
        {isRecording && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-t border-amber-200 dark:border-amber-800 px-4 py-2 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200 animate-pulse">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping"></span>
              <span className="font-bold">
                Recording Voice Query ({duration}s) • Model: gemini-3.5-transcribe
              </span>
            </div>
            <button
              type="button"
              disabled={isTranscribing}
              onClick={handleToggleVoiceInput}
              className="bg-rose-600 text-white font-bold px-3 py-1 rounded-lg text-xs hover:bg-rose-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              Stop &amp; Transcribe
            </button>
          </div>
        )}

        {/* Audio Transcribing Loading Status */}
        {isTranscribing && (
          <div className="bg-teal-50 dark:bg-teal-950/50 border-t border-teal-200 dark:border-teal-800 px-4 py-2 flex items-center gap-2 text-xs text-teal-800 dark:text-teal-200">
            <Sparkles className="w-4 h-4 text-teal-600 animate-spin" />
            <span className="font-bold">
              Transcribing audio with Gemini 3.5 Transcribe...
            </span>
          </div>
        )}

        {/* Bottom Input Console */}
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-2"
          >
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={`Ask ${currentPreset.name} (Enter to send, Shift+Enter for new line)...`}
                rows={2}
                disabled={isLoading || isRecording}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none leading-relaxed"
              />
            </div>

            <div className="flex items-center gap-1.5 pb-1">
              {/* Voice Dictation Button powered by gemini-3.5-transcribe */}
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isLoading || isTranscribing}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-rose-600 text-white border-rose-700 shadow-md animate-pulse'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-300'
                }`}
                title={
                  isRecording
                    ? 'Stop recording & transcribe with gemini-3.5-transcribe'
                    : 'Record voice input (Gemini 3.5 Transcribe)'
                }
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-teal-600" />}
              </button>

              {/* Send Message Button */}
              <button
                type="submit"
                disabled={!inputPrompt.trim() || isLoading || isRecording}
                className="bg-teal-700 hover:bg-teal-800 text-white p-2.5 rounded-xl font-bold transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                title="Send Message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <Cpu className="w-3 h-3 text-teal-500" />
              Engine:{' '}
              <strong className="text-slate-600 dark:text-slate-300">
                {isOnline ? selectedModel : 'Offline Hospital Directory'}
              </strong>
              &nbsp;• Audio:{' '}
              <strong className="text-slate-600 dark:text-slate-300">
                {isOnline ? 'gemini-3.5-transcribe' : 'Requires Internet'}
              </strong>
            </span>
            <span>Hospital decision support only. Confirm critical clinical actions.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
