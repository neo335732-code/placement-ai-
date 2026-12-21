import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeechEngine() {
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const sttSupported = Boolean(SpeechRecognition);
  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [sttError, setSttError] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ttsRate, setTtsRate] = useState(1.0);
  const [micAmplitude, setMicAmplitude] = useState(0);

  const recognitionRef = useRef(null);
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopMicMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicAmplitude(0);
  }, []);

  const startMicMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      streamRef.current = stream;
      audioCtxRef.current = ctx;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / (data.length * 255);
        setMicAmplitude(Math.min(1, avg * 2.5));
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      // Speech recognition may still handle permission directly
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    stopMicMeter();
    setIsRecording(false);
    setInterimTranscript("");
  }, [stopMicMeter]);

  const startListening = useCallback(
    (onFinalText) => {
      if (!SpeechRecognition) {
        setSttError("Browser Speech Recognition is unavailable in this browser. Type your response below.");
        return;
      }
      setSttError("");
      stopListening();

      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (event) => {
        let interim = "";
        let finalized = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalized += `${text} `;
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim);
        if (finalized.trim() && onFinalText) {
          onFinalText(finalized.trim());
        }
      };

      rec.onerror = (event) => {
        if (event.error !== "aborted") {
          setSttError(`Voice input error: ${event.error}. You can type or retry microphone.`);
        }
        stopListening();
      };

      rec.onend = () => {
        setIsRecording(false);
        stopMicMeter();
      };

      try {
        rec.start();
        recognitionRef.current = rec;
        setIsRecording(true);
        startMicMeter();
      } catch (err) {
        setSttError("Could not start microphone transcription.");
      }
    },
    [SpeechRecognition, startMicMeter, stopListening, stopMicMeter]
  );

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [ttsSupported]);

  const speak = useCallback(
    (text) => {
      if (!ttsSupported || !ttsEnabled || !text) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = ttsRate;
      utter.pitch = 1.02;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) => v.lang.startsWith("en") && /google|natural|aria|jenny|samantha/i.test(v.name)
      );
      if (preferred) utter.voice = preferred;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [ttsEnabled, ttsRate, ttsSupported]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    sttSupported,
    ttsSupported,
    isRecording,
    interimTranscript,
    sttError,
    isSpeaking,
    ttsEnabled,
    setTtsEnabled,
    ttsRate,
    setTtsRate,
    micAmplitude,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
