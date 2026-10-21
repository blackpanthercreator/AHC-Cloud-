import React, { useState, useRef } from 'react';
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
} from 'lucide-react';
import { useAudioRecorder } from '../../hooks/useAudioRecorder';
import { GeminiService } from '../../services/gemini';

interface AudioTranscriberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenChatWithText?: (text: string) => void;
  onInsertToActiveForm?: (text: string) => void;
}

export function AudioTranscriberModal({
  isOpen,
  onClose,
  onOpenChatWithText,
  onInsertToActiveForm,
}: AudioTranscriberModalProps) {
  const [activeTab, setActiveTab] = useState<'mic' | 'upload'>('mic');
  const [dictationMode, setDictationMode] = useState<'clinical' | 'prescription' | 'triage' | 'verbatim'>('clinical');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('audio/webm');
  
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Audio playback preview
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  const {
    isRecording,
    isPaused,
    duration,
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

  if (!isOpen) return null;

  const handleFileUpload = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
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

  const getDictationPrompt = () => {
    switch (dictationMode) {
      case 'clinical':
        return 'Transcribe this clinical medical dictation accurately. Organize into structured clinical notes (Chief Complaint, History of Present Illness, Examination Findings, Assessment, Plan) with proper medical terminology and spelling.';
      case 'prescription':
        return 'Transcribe this doctor prescription dictation. Format clearly with Medicine Names, Dosages, Route, Frequency (e.g. BD, TDS, OD), Duration, and Special Instructions. Correct any ambiguous drug names.';
      case 'triage':
        return 'Transcribe this emergency and OPD patient intake dictation. Highlight patient symptoms, onset, vital signs, allergies, and priority classification.';
      default:
        return 'Transcribe this audio recording accurately word-for-word with proper punctuation and medical terminology capitalization.';
    }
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

    setErrorMessage(null);
    setIsTranscribing(true);

    try {
      const result = await GeminiService.transcribeAudio({
        audioBase64: base64ToUse,
        mimeType: mimeToUse,
        prompt: getDictationPrompt(),
      });

      if (result.transcription) {
        setTranscribedText(result.transcription);
      } else {
        setErrorMessage('Transcription completed but no audible speech was detected.');
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      setErrorMessage(err.message || 'Failed to transcribe audio with Gemini 3.5.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopyText = () => {
    if (!transcribedText) return;
    navigator.clipboard.writeText(transcribedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadText = () => {
    if (!transcribedText) return;
    const blob = new Blob([transcribedText], { type: 'text/plain;charset=utf-8' });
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
      onOpenChatWithText(transcribedText);
      onClose();
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  const currentAudioSrc =
    activeTab === 'mic' && audioBlob
      ? URL.createObjectURL(audioBlob)
      : uploadedFile
      ? URL.createObjectURL(uploadedFile)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-sky-900 text-white px-5 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-teal-200 shadow-inner">
              <Mic className="w-5 h-5 text-emerald-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white tracking-tight">
                  Voice Transcribe & Clinical Dictation
                </h3>
                <span className="text-[10px] bg-emerald-400/20 text-emerald-200 font-mono px-2 py-0.5 rounded-full border border-emerald-300/30">
                  gemini-3.5-transcribe
                </span>
              </div>
              <p className="text-xs text-teal-100/80 font-medium">
                Dictate clinical notes, prescriptions, and intake history via microphone
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs & Dictation Style Ribbon */}
        <div className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
            <button
              onClick={() => setActiveTab('mic')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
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
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'upload'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Audio File
            </button>
          </div>

          {/* Dictation Mode Preset */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Format:
            </span>
            <select
              value={dictationMode}
              onChange={(e) => setDictationMode(e.target.value as any)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer shadow-2xs"
            >
              <option value="clinical">Clinical SOAP & Notes</option>
              <option value="prescription">Prescription / Rx Orders</option>
              <option value="triage">OPD Triage & Intake</option>
              <option value="verbatim">Exact Verbatim Speech</option>
            </select>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-slate-50/50 dark:bg-slate-900/50">
          {/* Tab 1: Live Microphone Recording Area */}
          {activeTab === 'mic' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col items-center justify-center text-center">
              <div className="relative mb-4">
                {isRecording && (
                  <>
                    <span className="absolute -inset-3 rounded-full bg-rose-500/20 animate-ping"></span>
                    <span className="absolute -inset-6 rounded-full bg-rose-500/10 animate-pulse"></span>
                  </>
                )}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranscribing}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-700 text-white scale-105'
                      : 'bg-teal-700 hover:bg-teal-800 text-white hover:scale-105'
                  }`}
                  title={isRecording ? 'Stop Recording' : 'Start Recording with Microphone'}
                >
                  {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                  {isRecording
                    ? isPaused
                      ? 'Recording Paused'
                      : 'Recording Audio Live...'
                    : audioBlob
                    ? 'Audio Recorded & Ready'
                    : 'Click Microphone to Start Dictating'}
                </h4>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  Duration: <strong className="text-teal-700 dark:text-teal-400">{formatSeconds(duration)}</strong>
                </p>
              </div>

              {/* Recording Controls */}
              {isRecording && (
                <div className="flex items-center gap-2 mt-4">
                  {isPaused ? (
                    <button
                      onClick={resumeRecording}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </button>
                  ) : (
                    <button
                      onClick={pauseRecording}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  )}
                  <button
                    onClick={stopRecording}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                  >
                    Done Recording
                  </button>
                </div>
              )}

              {/* Recorded Audio Audio Player Preview */}
              {audioBlob && !isRecording && (
                <div className="w-full max-w-md mt-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <Volume2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="font-semibold">Recorded Voice Clip ({formatSeconds(duration)})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={resetRecorder}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                      title="Re-record"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleTranscribe}
                      disabled={isTranscribing}
                      className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Transcribe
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
                accept="audio/*"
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
                {uploadedFile ? uploadedFile.name : 'Upload Audio File for Transcription'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Supports WAV, MP3, M4A, WEBM, OGG recorded consultations
              </p>

              {uploadedFile && (
                <div className="mt-4 flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-lg">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                  <button
                    onClick={handleTranscribe}
                    disabled={isTranscribing}
                    className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Transcribe with Gemini 3.5
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Transcribing in progress spinner */}
          {isTranscribing && (
            <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-2xl p-5 flex items-center justify-center gap-3 text-teal-800 dark:text-teal-200">
              <Sparkles className="w-5 h-5 animate-spin text-teal-600" />
              <div className="text-left">
                <p className="font-bold text-xs">Transcribing with gemini-3.5-transcribe...</p>
                <p className="text-[11px] text-teal-600 dark:text-teal-300">
                  Extracting medical speech and clinical terminology accurately
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {(errorMessage || micError) && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1">{errorMessage || micError}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-700 hover:text-rose-900 font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Transcribed Text Result Workspace */}
          {transcribedText && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
              <div className="bg-slate-100 dark:bg-slate-700/60 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  Transcription Output
                  <span className="text-[10px] text-slate-400 font-normal">
                    ({transcribedText.split(/\s+/).filter(Boolean).length} words)
                  </span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleCopyText}
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1 text-[11px] font-semibold"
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
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors"
                    title="Download .txt"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4">
                <textarea
                  value={transcribedText}
                  onChange={(e) => setTranscribedText(e.target.value)}
                  rows={6}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 font-normal select-text"
                />
              </div>

              {/* Action buttons below result */}
              <div className="px-4 pb-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-700 pt-3">
                <div className="flex items-center gap-2">
                  {onInsertToActiveForm && (
                    <button
                      onClick={() => {
                        onInsertToActiveForm(transcribedText);
                        onClose();
                      }}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                    >
                      Insert into Prescription / Form
                    </button>
                  )}
                  {onOpenChatWithText && (
                    <button
                      onClick={handleSendToChat}
                      className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Send to Gemini Chat
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setTranscribedText('')}
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium"
                >
                  Clear Result
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-5 py-2.5 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
          <span>Engine: <strong>gemini-3.5-transcribe</strong> (@google/genai)</span>
          <span>Audio is processed securely on the server.</span>
        </div>
      </div>
    </div>
  );
}
