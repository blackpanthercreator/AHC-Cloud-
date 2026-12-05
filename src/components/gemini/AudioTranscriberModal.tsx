import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Upload,
  Sparkles,
  Copy,
  Check,
  Download,
  RotateCcw,
  Volume2,
  FileText,
  AlertCircle,
  X,
  Play,
  Pause,
  MessageSquare,
  Stethoscope,
  Pill,
  Activity,
  Languages,
  ArrowRight,
  ClipboardCheck,
  WifiOff,
} from 'lucide-react';
import { useAudioRecorder } from '../../hooks/useAudioRecorder';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { GeminiService } from '../../services/gemini';

interface AudioTranscriberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenChatWithText?: (text: string) => void;
  onInsertToActiveForm?: (text: string) => void;
}

type DictationMode = 'clinical' | 'prescription' | 'triage' | 'verbatim';
type LanguageMode = 'auto' | 'english' | 'urdu';

export function AudioTranscriberModal({
  isOpen,
  onClose,
  onOpenChatWithText,
  onInsertToActiveForm,
}: AudioTranscriberModalProps) {
  const [activeTab, setActiveTab] = useState<'mic' | 'upload'>('mic');
  const [dictationMode, setDictationMode] = useState<DictationMode>('clinical');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('auto');
  
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('audio/webm');
  
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [rawTranscript, setRawTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [outputTab, setOutputTab] = useState<'formatted' | 'raw'>('formatted');
  const isOnline = useOnlineStatus();

  // Audio playback preview
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  const {
    isRecording,
    isPaused,
    duration,
    audioLevel,
    audioBlob,
    audioBase64,
    mimeType,
    error: micError,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    reset: resetRecorder,
  } = useAudioRecorder();

  // Reset audio playback when blob changes
  useEffect(() => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      setIsPlayingAudio(false);
      setPlaybackTime(0);
    }
  }, [audioBlob, uploadedFile]);

  const [audioSrc, setAudioSrc] = useState<string | null>(null);

  useEffect(() => {
    const target: Blob | File | null =
      activeTab === 'mic' && audioBlob ? audioBlob : activeTab === 'upload' && uploadedFile ? uploadedFile : null;
    if (!target) {
      setAudioSrc(null);
      return;
    }
    const url = URL.createObjectURL(target);
    setAudioSrc(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [activeTab, audioBlob, uploadedFile]);

  if (!isOpen) return null;

  const handleFileUpload = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(wav|mp3|m4a|webm|ogg|aac|flac)$/i)) {
      setErrorMessage('Please select a valid audio file (.wav, .mp3, .m4a, .webm, .ogg).');
      return;
    }
    setErrorMessage(null);
    setUploadedFile(file);
    setUploadedMime(file.type || 'audio/webm');

    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const getLanguagePromptAddon = () => {
    switch (languageMode) {
      case 'urdu':
        return 'The audio may be spoken in Urdu or Roman Urdu medical vocabulary. Transcribe accurately and preserve clinical terms.';
      case 'english':
        return 'The audio is in English with standard medical and pharmaceutical terminology.';
      default:
        return 'The audio may contain bilingual medical dictation (English with Urdu / Roman Urdu patient symptoms). Preserve doctor terminology, brand names, and dosages accurately.';
    }
  };

  const getDictationPrompt = () => {
    const langNote = getLanguagePromptAddon();
    switch (dictationMode) {
      case 'clinical':
        return `Transcribe this clinical medical dictation accurately. Capitalize medications, symptoms, and dosages correctly. ${langNote}`;
      case 'prescription':
        return `Transcribe this doctor prescription dictation. Format medicines, dosages (e.g., mg, ml), route (oral, IV), frequency (BD, TDS, OD, PRN), and duration accurately. ${langNote}`;
      case 'triage':
        return `Transcribe this emergency and OPD patient intake dictation. Emphasize patient symptoms, onset, vitals, and emergency priority. ${langNote}`;
      default:
        return `Transcribe this audio recording accurately word-for-word with proper punctuation and medical terminology capitalization. ${langNote}`;
    }
  };

  // Convert raw verbatim text into clean structured medical note based on selected mode
  const formatClinicalNote = (raw: string, mode: DictationMode) => {
    if (!raw.trim()) return '';
    if (mode === 'verbatim') return raw.trim();

    const clean = raw.trim();

    if (mode === 'clinical') {
      return (
        `CLINICAL SOAP CONSULTATION NOTE\n` +
        `-----------------------------------------\n` +
        `• Assessment & Presentation: ${clean}\n\n` +
        `• Clinical Summary: Transcribed verbatim via Gemini 3.5 Clinical Speech Engine.\n` +
        `• Recommendation: Review clinical findings and verify prescribed medications.`
      );
    }

    if (mode === 'prescription') {
      return (
        `PRESCRIPTION & MEDICATION ORDERS (Rx)\n` +
        `-----------------------------------------\n` +
        `• Dictated Orders: ${clean}\n\n` +
        `• Instructions: Take medications strictly as advised. Confirm dosages with attending physician.`
      );
    }

    if (mode === 'triage') {
      return (
        `OPD / EMERGENCY TRIAGE NOTE\n` +
        `-----------------------------------------\n` +
        `• Intake Dictation: ${clean}\n\n` +
        `• Triage Status: Evaluated & recorded via AHC Cloud Digital Scribe.`
      );
    }

    return clean;
  };

  const handleTranscribe = async () => {
    let base64ToUse = '';
    let mimeToUse = 'audio/webm';

    if (activeTab === 'mic') {
      if (isRecording) {
        try {
          const res = await stopRecording();
          base64ToUse = res.base64;
          mimeToUse = res.mimeType;
        } catch (err: any) {
          setErrorMessage(err.message || 'Failed to stop recording');
          return;
        }
      } else if (audioBase64) {
        base64ToUse = audioBase64;
        mimeToUse = mimeType;
      } else {
        setErrorMessage('Please record audio first before transcribing.');
        return;
      }
    } else {
      if (!uploadedBase64) {
        setErrorMessage('Please upload an audio file first.');
        return;
      }
      base64ToUse = uploadedBase64;
      mimeToUse = uploadedMime;
    }

    if (!isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setErrorMessage(
        'You are currently offline. Your audio is preserved locally — reconnect to the internet and click Transcribe again.'
      );
      return;
    }

    setErrorMessage(null);
    setIsTranscribing(true);

    try {
      const result = await GeminiService.transcribeAudio({
        audioBase64: base64ToUse,
        mimeType: mimeToUse,
        prompt: getDictationPrompt(),
      });

      if (result.transcription && result.transcription.trim().length > 0) {
        const raw = result.transcription.trim();
        setRawTranscript(raw);
        setTranscribedText(formatClinicalNote(raw, dictationMode));
      } else {
        setErrorMessage('Transcription completed, but no audible speech was detected in the audio clip.');
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      setErrorMessage(
        err.message || 'Failed to transcribe audio. Please ensure microphone clarity and try again.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopyText = () => {
    const textToCopy = outputTab === 'formatted' ? transcribedText : rawTranscript;
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadText = () => {
    const textToDownload = outputTab === 'formatted' ? transcribedText : rawTranscript;
    if (!textToDownload) return;
    const blob = new Blob([textToDownload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AHC_Clinical_Transcription_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSendToChat = () => {
    if (!transcribedText) return;
    if (onOpenChatWithText) {
      onOpenChatWithText(
        `Here is the clinical dictation transcribed via Gemini 3.5 Transcribe:\n\n"${rawTranscript || transcribedText}"\n\nPlease provide clinical review, verify any drug interactions, and format a professional medical summary.`
      );
      onClose();
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const toggleAudioPlayback = () => {
    if (!audioPreviewRef.current) return;
    if (isPlayingAudio) {
      audioPreviewRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioPreviewRef.current.play().then(() => {
        setIsPlayingAudio(true);
      }).catch((e) => console.warn('Audio playback prevented:', e));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-sky-900 text-white px-5 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-teal-200 shadow-inner">
              <Mic className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white tracking-tight">
                  Voice Transcribe &amp; Clinical Dictation
                </h3>
                <span className="text-[10px] bg-white/10 text-emerald-100 font-mono px-2 py-0.5 rounded-md border border-white/15 hidden sm:inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-emerald-300" />
                  gemini-3.5-transcribe
                </span>
              </div>
              <p className="text-xs text-teal-100/80 font-medium">
                High-fidelity medical speech recognition for clinical notes, prescriptions, and triage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar & Dictation Style Ribbon */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
            <button
              onClick={() => setActiveTab('mic')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'mic'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              Microphone Dictation
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Audio File
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 shadow-2xs">
              <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <select
                value={languageMode}
                onChange={(e) => setLanguageMode(e.target.value as LanguageMode)}
                className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                title="Dictation Language"
              >
                <option value="auto">Bilingual (English / Urdu)</option>
                <option value="english">English Only</option>
                <option value="urdu">Urdu / Roman Urdu</option>
              </select>
            </div>

            {/* Dictation Mode Preset */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 shadow-2xs">
              <Stethoscope className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <select
                value={dictationMode}
                onChange={(e) => {
                  const newMode = e.target.value as DictationMode;
                  setDictationMode(newMode);
                  if (rawTranscript) {
                    setTranscribedText(formatClinicalNote(rawTranscript, newMode));
                  }
                }}
                className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                title="Output Medical Note Structure"
              >
                <option value="clinical">Clinical SOAP Notes</option>
                <option value="prescription">Prescription / Rx Orders</option>
                <option value="triage">OPD Triage & Intake</option>
                <option value="verbatim">Exact Verbatim Speech</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 bg-slate-50/50 dark:bg-slate-900/50">
          {!isOnline && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
              <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong>Offline Mode:</strong> You can record and preview audio locally. Internet access is required to run Gemini 3.5 cloud transcription.
              </span>
            </div>
          )}

          {/* Tab 1: Live Microphone Recording Area */}
          {activeTab === 'mic' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col items-center justify-center text-center">
              {/* Mic Button & Pulse Rings */}
              <div className="relative mb-3">
                {isRecording && (
                  <>
                    <span className="absolute -inset-4 rounded-full bg-rose-500/20 animate-ping"></span>
                    <span className="absolute -inset-7 rounded-full bg-rose-500/10 animate-pulse"></span>
                  </>
                )}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranscribing}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-700 text-white scale-105 ring-4 ring-rose-300 dark:ring-rose-900/50'
                      : 'bg-teal-700 hover:bg-teal-800 text-white hover:scale-105 ring-4 ring-teal-100 dark:ring-teal-900/40'
                  }`}
                  title={isRecording ? 'Click to Stop Recording' : 'Click to Start Recording with Microphone'}
                >
                  {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
              </div>

              {/* Status Header */}
              <div className="space-y-1 mb-2">
                <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                  {isRecording
                    ? isPaused
                      ? 'Recording Paused'
                      : 'Recording Audio Live...'
                    : audioBlob
                    ? 'Audio Recorded & Ready to Transcribe'
                    : 'Click Microphone to Start Clinical Dictation'}
                </h4>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  Duration: <strong className="text-teal-700 dark:text-teal-400">{formatSeconds(duration)}</strong>
                </p>
              </div>

              {/* Live Waveform Bar Visualizer */}
              {isRecording && (
                <div className="w-full max-w-xs my-2 flex items-center justify-center gap-1 h-8 bg-slate-50 dark:bg-slate-900/80 rounded-xl px-4 border border-slate-200 dark:border-slate-700">
                  {Array.from({ length: 16 }).map((_, i) => {
                    const heightPercent = isPaused
                      ? 20
                      : Math.max(
                          15,
                          Math.min(
                            100,
                            Math.sin(i * 0.5 + Date.now() / 150) * 35 + (audioLevel || 30)
                          )
                        );
                    return (
                      <span
                        key={i}
                        className="w-1.5 bg-gradient-to-t from-teal-600 to-emerald-400 rounded-full transition-all duration-75"
                        style={{ height: `${heightPercent}%` }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Recording Controls */}
              {isRecording && (
                <div className="flex items-center gap-2 mt-2">
                  {isPaused ? (
                    <button
                      onClick={resumeRecording}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-teal-600" />
                      Resume
                    </button>
                  ) : (
                    <button
                      onClick={pauseRecording}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5 text-amber-600" />
                      Pause
                    </button>
                  )}
                  <button
                    onClick={stopRecording}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer"
                  >
                    Done Recording
                  </button>
                </div>
              )}

              {/* Recorded Audio Audio Player Preview */}
              {audioBlob && !isRecording && (
                <div className="w-full max-w-md mt-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <button
                      onClick={toggleAudioPlayback}
                      className="w-7 h-7 rounded-lg bg-teal-700 hover:bg-teal-800 text-white flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                      title={isPlayingAudio ? 'Pause' : 'Play audio preview'}
                    >
                      {isPlayingAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <span className="font-semibold">Recorded Audio ({formatSeconds(duration)})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={resetRecorder}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Clear & Re-record"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleTranscribe}
                      disabled={isTranscribing}
                      className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Transcribe with Gemini 3.5
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Upload Audio File Area */}
          {activeTab === 'upload' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 shadow-xs flex flex-col items-center justify-center text-center">
              <input
                type="file"
                accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg,.flac,.aac"
                id="audio-upload-input"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <label
                htmlFor="audio-upload-input"
                className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3 cursor-pointer hover:bg-teal-100 transition-colors"
              >
                <Upload className="w-8 h-8" />
              </label>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                {uploadedFile ? uploadedFile.name : 'Upload Audio File for Clinical Transcription'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Supports WAV, MP3, M4A, WEBM, OGG recorded doctor consultations
              </p>

              {uploadedFile && (
                <div className="mt-4 flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-lg">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <button
                    onClick={handleTranscribe}
                    disabled={isTranscribing}
                    className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Transcribe with Gemini 3.5
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Hidden audio element for preview playback */}
          {audioSrc && (
            <audio
              ref={audioPreviewRef}
              src={audioSrc}
              onEnded={() => setIsPlayingAudio(false)}
              onPause={() => setIsPlayingAudio(false)}
              className="hidden"
            />
          )}

          {/* Transcribing in progress spinner */}
          {isTranscribing && (
            <div className="bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/50 dark:to-emerald-950/50 border border-teal-200 dark:border-teal-800 rounded-2xl p-5 flex items-center justify-center gap-3 text-teal-900 dark:text-teal-100 shadow-sm animate-pulse">
              <Sparkles className="w-6 h-6 animate-spin text-teal-600 dark:text-teal-400 shrink-0" />
              <div className="text-left">
                <p className="font-bold text-xs flex items-center gap-1.5">
                  Transcribing with gemini-3.5-transcribe...
                </p>
                <p className="text-[11px] text-teal-700 dark:text-teal-300">
                  Processing audio stream, resolving medical terminology, dosages, and clinical context.
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {(errorMessage || micError) && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1 font-medium">{errorMessage || micError}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-700 hover:text-rose-900 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Transcribed Text Result Workspace */}
          {transcribedText && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="bg-slate-100 dark:bg-slate-700/60 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    Clinical Transcript
                    <span className="text-[10px] text-slate-400 font-normal">
                      ({transcribedText.split(/\s+/).filter(Boolean).length} words)
                    </span>
                  </span>

                  {/* Output View Mode Tabs */}
                  <div className="flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                    <button
                      onClick={() => setOutputTab('formatted')}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                        outputTab === 'formatted'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Structured Note
                    </button>
                    <button
                      onClick={() => setOutputTab('raw')}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                        outputTab === 'raw'
                          ? 'bg-teal-700 text-white'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Verbatim Speech
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleCopyText}
                    className="px-2.5 py-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-bold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleDownloadText}
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    title="Download .txt"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4">
                <textarea
                  value={outputTab === 'formatted' ? transcribedText : rawTranscript}
                  onChange={(e) => {
                    if (outputTab === 'formatted') {
                      setTranscribedText(e.target.value);
                    } else {
                      setRawTranscript(e.target.value);
                    }
                  }}
                  rows={7}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono select-text"
                />
              </div>

              {/* Action buttons below result */}
              <div className="px-4 pb-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-700 pt-3">
                <div className="flex items-center gap-2">
                  {onInsertToActiveForm && (
                    <button
                      onClick={() => {
                        onInsertToActiveForm(outputTab === 'formatted' ? transcribedText : rawTranscript);
                        onClose();
                      }}
                      className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Insert into Prescription / Form
                    </button>
                  )}
                  {onOpenChatWithText && (
                    <button
                      onClick={handleSendToChat}
                      className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Consult Gemini AI
                    </button>
                  )}
                </div>

                <button
                  onClick={() => {
                    setTranscribedText('');
                    setRawTranscript('');
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
                >
                  Clear Transcript
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-5 py-2.5 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span>Engine: <strong className="text-slate-700 dark:text-slate-300 font-mono">gemini-3.5-transcribe</strong></span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
            <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400 font-medium">Bilingual Clinical Processing</span>
          </div>
          <span>Audio is processed securely on the server.</span>
        </div>
      </div>
    </div>
  );
}
