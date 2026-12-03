import { useState, useRef, useEffect, useCallback } from 'react';

export interface AudioRecorderState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number; // in seconds
  audioLevel: number; // 0 to 100
  audioBlob: Blob | null;
  audioBase64: string | null;
  mimeType: string;
  error: string | null;
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('audio/webm');
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopAudioLevelMeter = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevel(0);
  };

  const startAudioLevelMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume().catch(() => {});
      }
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((average / 128) * 100));
        setAudioLevel(normalized);

        animFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (e) {
      console.warn('AudioContext level meter initialization failed:', e);
    }
  };

  const startRecording = useCallback(async () => {
    setError(null);
    setAudioBlob(null);
    setAudioBase64(null);
    chunksRef.current = [];
    setDuration(0);
    setAudioLevel(0);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      // Select best supported mimeType safely (undefined lets browser pick native format on Safari/iOS)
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

      const resolvedMime = recorder.mimeType || selectedMime || 'audio/webm';
      mimeTypeRef.current = resolvedMime;
      setMimeType(resolvedMime);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeTypeRef.current || 'audio/webm';
        mimeTypeRef.current = finalMime;
        setMimeType(finalMime);

        const fullBlob = new Blob(chunksRef.current, { type: finalMime });
        setAudioBlob(fullBlob);

        if (fullBlob.size > 0) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = reader.result as string;
            setAudioBase64(res);
          };
          reader.readAsDataURL(fullBlob);
        }

        // Stop all audio tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        stopAudioLevelMeter();
        setIsRecording(false);
        setIsPaused(false);
        clearTimer();
      };

      recorder.start(250); // Slice every 250ms
      setIsRecording(true);
      setIsPaused(false);

      // Start live volume / sound wave analyzer
      startAudioLevelMeter(stream);

      clearTimer();
      timerRef.current = window.setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone recording error:', err);
      let msg = 'Failed to access microphone.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Microphone permission was denied. Please allow microphone access in your browser settings.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No microphone device was detected on your system.';
      } else if (err.message) {
        msg = err.message;
      }
      setError(msg);
      setIsRecording(false);
      setIsPaused(false);
      stopAudioLevelMeter();
      clearTimer();
    }
  }, []);

  const stopRecording = useCallback((): Promise<{ blob: Blob; base64: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        const bufferedMime = mimeTypeRef.current || 'audio/webm';
        const bufferedBlob = new Blob(chunksRef.current, { type: bufferedMime });
        if (bufferedBlob.size >= 32) {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({ blob: bufferedBlob, base64: reader.result as string, mimeType: bufferedMime });
          };
          reader.onerror = () => reject(new Error('Failed to read recorded audio'));
          reader.readAsDataURL(bufferedBlob);
          return;
        }
        reject(new Error('Recorder is not active.'));
        return;
      }

      recorder.addEventListener(
        'stop',
        () => {
          const finalMime = recorder.mimeType || mimeTypeRef.current || 'audio/webm';
          const fullBlob = new Blob(chunksRef.current, { type: finalMime });
          if (fullBlob.size < 32) {
            reject(new Error('No audio was captured. Please speak clearly for at least 1 second and try again.'));
            return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
            const b64 = reader.result as string;
            resolve({ blob: fullBlob, base64: b64, mimeType: finalMime });
          };
          reader.onerror = () => reject(new Error('Failed to read recorded audio'));
          reader.readAsDataURL(fullBlob);
        },
        { once: true }
      );

      try {
        if (recorder.state === 'recording') {
          recorder.requestData();
        }
      } catch {
        // Ignore if browser does not support requestData while stopping
      }
      recorder.stop();
    });
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      clearTimer();
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = window.setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    stopAudioLevelMeter();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
    setIsPaused(false);
    setDuration(0);
    setAudioLevel(0);
    setAudioBlob(null);
    setAudioBase64(null);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      stopAudioLevelMeter();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    isRecording,
    isPaused,
    duration,
    audioLevel,
    audioBlob,
    audioBase64,
    mimeType,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    reset,
  };
}
