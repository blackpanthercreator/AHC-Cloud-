import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Sparkles, StopCircle, Loader2, WifiOff } from 'lucide-react';
import { store } from '../../services/store';
import { GeminiService } from '../../services/gemini';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

interface VoiceInputButtonProps {
  /**
   * Callback invoked whenever new speech transcript is recognized.
   * Passes the updated combined text.
   */
  onTranscript: (newText: string) => void;
  /**
   * Current value of the input field to append recognized speech to.
   */
  currentValue?: string;
  /**
   * Optional custom button label (e.g. "Voice Dictate")
   */
  label?: string;
  /**
   * Size variant
   */
  size?: 'xs' | 'sm' | 'md';
  /**
   * Additional CSS class name
   */
  className?: string;
  /**
   * Optional prompt hint for Gemini 3.5 transcription
   */
  promptHint?: string;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onTranscript,
  currentValue = '',
  label,
  size = 'sm',
  className = '',
  promptHint,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const isOnline = useOnlineStatus();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone recording is not supported in this browser.');
      }

      chunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      let selectedMime: string | undefined;
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        const candidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
          'audio/ogg',
        ];
        selectedMime = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      }

      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      mimeTypeRef.current = recorder.mimeType || selectedMime || 'audio/webm';
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.start(250);
      setIsRecording(true);

      store.addToast(
        'Voice Dictation Active',
        'Recording audio. Click again when finished speaking.',
        'info',
        'Dictation'
      );
    } catch (err: any) {
      console.error('Microphone recording error:', err);
      let msg = 'Failed to access microphone.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Microphone permission was denied. Please allow microphone access in your browser.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No microphone device was detected on your system.';
      } else if (err.message) {
        msg = err.message;
      }
      store.addToast('Microphone Error', msg, 'warning', 'Dictation');
      setIsRecording(false);
    }
  };

  const stopRecordingAndTranscribe = async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      setIsRecording(false);
      return;
    }

    setIsRecording(false);
    setIsTranscribing(true);

    try {
      const base64Audio = await new Promise<string>((resolve, reject) => {
        recorder.addEventListener(
          'stop',
          () => {
            const finalMime = recorder.mimeType || mimeTypeRef.current || 'audio/webm';
            mimeTypeRef.current = finalMime;
            const blob = new Blob(chunksRef.current, { type: finalMime });
            if (blob.size < 32) {
              reject(new Error('No audio was captured. Please speak clearly for at least 1 second.'));
              return;
            }
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error('Failed to read audio blob'));
            reader.readAsDataURL(blob);
          },
          { once: true }
        );

        try {
          if (recorder.state === 'recording') {
            recorder.requestData();
          }
        } catch {
          // ignore
        }
        recorder.stop();
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      });

      const result = await GeminiService.transcribeAudio({
        audioBase64: base64Audio,
        mimeType: mimeTypeRef.current,
        prompt:
          promptHint ||
          'Transcribe this medical or clinical voice dictation accurately. Capitalize medications, clinical terms, and dosages correctly.',
      });

      if (result.transcription) {
        const prefix = currentValue ? currentValue.trim() + ' ' : '';
        const updated = prefix + result.transcription.trim();
        onTranscript(updated);
        store.addToast(
          'Transcription Complete',
          `Transcribed with ${result.model}`,
          'success',
          'Dictation'
        );
      } else {
        store.addToast(
          'No Speech Detected',
          'No audible speech was recognized in the audio clip.',
          'warning',
          'Dictation'
        );
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      store.addToast(
        'Transcription Error',
        err.message || 'Failed to transcribe audio.',
        'warning',
        'Dictation'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const toggleRecording = () => {
    if (isTranscribing) return;
    if (isRecording) {
      stopRecordingAndTranscribe();
    } else {
      if (!isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        store.addToast(
          'Offline Mode',
          'Live voice dictation requires an internet connection. Please type notes directly while offline.',
          'warning',
          'Dictation'
        );
        return;
      }
      startRecording();
    }
  };

  const sizeClasses = {
    xs: 'px-2 py-1 text-[10px]',
    sm: 'px-2.5 py-1 text-[11px]',
    md: 'px-3 py-1.5 text-xs',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={toggleRecording}
        disabled={isTranscribing}
        title={
          isRecording
            ? 'Click to stop and transcribe with Gemini 3.5 Transcribe'
            : isTranscribing
            ? 'Transcribing audio...'
            : !isOnline
            ? 'Offline — Live voice dictation requires internet connection'
            : 'Click to record voice dictation (powered by gemini-3.5-transcribe)'
        }
        className={`inline-flex items-center gap-1.5 font-bold rounded-lg transition-all shadow-2xs select-none active:scale-95 cursor-pointer ${
          sizeClasses[size]
        } ${
          isRecording
            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-2 ring-rose-400/50'
            : isTranscribing
            ? 'bg-teal-100 text-teal-800 border border-teal-300'
            : !isOnline
            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300/80'
            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300/80 hover:border-emerald-400'
        }`}
      >
        {isRecording ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-200 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            <Mic className="w-3.5 h-3.5 text-white" />
            <span>{label || 'Recording... (Stop)'}</span>
            <StopCircle className="w-3.5 h-3.5 ml-0.5 text-rose-100" />
          </>
        ) : isTranscribing ? (
          <>
            <Loader2 className="w-3.5 h-3.5 text-teal-700 animate-spin" />
            <span>Transcribing...</span>
          </>
        ) : !isOnline ? (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-600" />
            <span>{label || 'Voice (Offline)'}</span>
          </>
        ) : (
          <>
            <Mic className="w-3.5 h-3.5 text-emerald-600" />
            <span>{label || 'Voice Dictate'}</span>
            <Sparkles className="w-3 h-3 text-emerald-500/80" />
          </>
        )}
      </button>

      {isRecording && (
        <span className="text-[10px] text-rose-600 font-semibold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 animate-pulse hidden sm:inline-block">
          🎙️ Recording for Gemini 3.5...
        </span>
      )}
    </div>
  );
};
