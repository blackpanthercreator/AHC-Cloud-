import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Sparkles, StopCircle } from 'lucide-react';
import { store } from '../../services/store';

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
   * BCP 47 language tag (default 'en-US', e.g. 'en-PK' or 'ur-PK')
   */
  lang?: string;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onTranscript,
  currentValue = '',
  label,
  size = 'sm',
  className = '',
  lang = 'en-US',
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [interimText, setInterimText] = useState('');
  const recognitionRef = useRef<any>(null);
  const baseValueRef = useRef<string>(currentValue);

  // Keep track of baseValue when starting recording
  useEffect(() => {
    if (!isListening) {
      baseValueRef.current = currentValue;
    }
  }, [currentValue, isListening]);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
    }
  }, []);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      store.addToast(
        'Speech Recognition Unavailable',
        'Your current browser does not support the Web Speech API. Please use Google Chrome, Microsoft Edge, or Apple Safari.',
        'warning',
        'Doctor Workspace'
      );
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;

      baseValueRef.current = currentValue;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText('');
        store.addToast(
          'Voice Dictation Active',
          'Listening... Speak clearly into your microphone.',
          'info',
          'Doctor Workspace'
        );
      };

      recognition.onresult = (event: any) => {
        let finalChunk = '';
        let currentInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0].transcript;
          if (result.isFinal) {
            finalChunk += text;
          } else {
            currentInterim += text;
          }
        }

        if (finalChunk) {
          const prefix = baseValueRef.current ? baseValueRef.current.trim() + ' ' : '';
          const updated = prefix + finalChunk.trim();
          baseValueRef.current = updated;
          onTranscript(updated);
          setInterimText('');
        } else if (currentInterim) {
          setInterimText(currentInterim);
          const prefix = baseValueRef.current ? baseValueRef.current.trim() + ' ' : '';
          onTranscript(prefix + currentInterim);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        setInterimText('');

        if (event.error === 'not-allowed') {
          store.addToast(
            'Microphone Access Denied',
            'Please grant microphone permission in your browser URL bar to use voice dictation.',
            'warning',
            'Doctor Workspace'
          );
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          store.addToast(
            'Voice Input Error',
            `Dictation stopped: ${event.error}`,
            'warning',
            'Doctor Workspace'
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    setIsListening(false);
    setInterimText('');
  };

  const toggleVoice = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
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
        onClick={toggleVoice}
        title={
          isListening
            ? 'Click to stop voice dictation'
            : isSupported
            ? 'Click to start hands-free voice dictation (Speech-to-Text)'
            : 'Web Speech API not supported in this browser'
        }
        className={`inline-flex items-center gap-1.5 font-bold rounded-lg transition-all shadow-2xs select-none active:scale-95 ${
          sizeClasses[size]
        } ${
          isListening
            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-2 ring-rose-400/50'
            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300/80 hover:border-emerald-400'
        }`}
      >
        {isListening ? (
          <>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-200 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            <Mic className="w-3.5 h-3.5 text-white" />
            <span>{label || 'Listening... (Stop)'}</span>
            <StopCircle className="w-3.5 h-3.5 ml-0.5 text-rose-100" />
          </>
        ) : (
          <>
            <Mic className="w-3.5 h-3.5 text-emerald-600" />
            <span>{label || 'Voice Input'}</span>
            <Sparkles className="w-3 h-3 text-emerald-500/80" />
          </>
        )}
      </button>

      {isListening && (
        <span className="text-[10px] text-rose-600 font-semibold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 animate-pulse hidden sm:inline-block">
          🎙️ Speak into microphone...
        </span>
      )}
    </div>
  );
};
