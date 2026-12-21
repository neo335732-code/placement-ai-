import { useCallback, useEffect, useRef, useState } from "react";
import { getSessionLlmConfig, getStoredToken } from "../services/api";

function classifyViseme(word = "") {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return { open: 0.16, wide: 0.12, round: 0 };
  const first = clean[0];
  if ("pbm".includes(first)) return { open: 0.08, wide: 0.0, round: 0.0 };
  if (/[ou]/.test(clean)) return { open: 0.65, wide: 0.05, round: 0.82 };
  if (/[ei]/.test(clean)) return { open: 0.5, wide: 0.8, round: 0.0 };
  if (/[a]/.test(clean)) return { open: 0.88, wide: 0.45, round: 0.15 };
  return { open: 0.45, wide: 0.35, round: 0.2 };
}

function splitSentences(text = "") {
  const parts = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
  return parts ? parts.map((p) => p.trim()).filter(Boolean) : [text];
}

/**
 * Full-duplex conversational voice hook:
 * - Unlocks browser audio reliably via user gesture
 * - Optional Neural MP3 TTS (/api/avatars/tts) with real Web Audio AnalyserNode lip-sync
 * - Sentence-chunked Web Speech TTS with Chromium cancel/resume race fixes & voice caching
 * - Self-echo gating while AI speaks (prevents laptop speakers from transcribing AI voice as user input)
 * - Deliberate high-threshold VAD barge-in interruption + 1.8s silence end-of-turn auto-submit
 */
export function useConversationalVoice({
  handsFree = true,
  silenceDelayMs = 1900,
  bargeInEnabled = true,
  voiceGender = "female",
  neuralTtsEnabled = false,
  onAutoSubmitTurn,
  onInterrupted,
}) {
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const sttSupported = Boolean(SpeechRecognition);
  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [speechBlocked, setSpeechBlocked] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVadSpeech, setIsVadSpeech] = useState(false);
  const [micAmplitude, setMicAmplitude] = useState(0);
  const [interimText, setInterimText] = useState("");
  const [sttError, setSttError] = useState("");
  const [silenceProgress, setSilenceProgress] = useState(0);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [ttsRate, setTtsRate] = useState(1.0);
  const [voiceLocale, setVoiceLocale] = useState("en-IN");
  const [lipSync, setLipSync] = useState({ open: 0, wide: 0, round: 0 });
  const [voicesReady, setVoicesReady] = useState([]);

  const [devices, setDevices] = useState({ audioInputs: [], videoInputs: [] });
  const [selectedMicId, setSelectedMicId] = useState("");
  const [selectedCamId, setSelectedCamId] = useState("");

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const lipRafRef = useRef(null);
  const audioElRef = useRef(null);
  const ttsKeepAliveRef = useRef(null);
  const speakTimerRef = useRef(null);

  const isSpeakingRef = useRef(false);
  isSpeakingRef.current = isSpeaking;
  const echoCooldownUntilRef = useRef(0);

  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const bargeInRef = useRef(bargeInEnabled);
  bargeInRef.current = bargeInEnabled;
  const onAutoSubmitRef = useRef(onAutoSubmitTurn);
  onAutoSubmitRef.current = onAutoSubmitTurn;
  const onInterruptRef = useRef(onInterrupted);
  onInterruptRef.current = onInterrupted;

  const transcriptBufferRef = useRef("");
  const lastSpeechAtRef = useRef(0);
  const vadStreakStartRef = useRef(0);
  const speakTokenRef = useRef(0);
  const targetVisemeRef = useRef({ open: 0, wide: 0, round: 0 });
  const lastBoundaryAtRef = useRef(0);

  // Cache browser SpeechSynthesis voices reliably
  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length) setVoicesReady(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
    };
  }, [ttsSupported]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        audioInputs: list.filter((d) => d.kind === "audioinput"),
        videoInputs: list.filter((d) => d.kind === "videoinput"),
      });
    } catch {}
  }, []);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  const unlockAudio = useCallback(() => {
    setAudioUnlocked(true);
    setSpeechBlocked(false);
    if (ttsSupported) {
      try {
        window.speechSynthesis.resume();
      } catch {}
    }
  }, [ttsSupported]);

  const stopSpeaking = useCallback(() => {
    speakTokenRef.current += 1;
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (ttsKeepAliveRef.current) {
      clearInterval(ttsKeepAliveRef.current);
      ttsKeepAliveRef.current = null;
    }
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.src = "";
      } catch {}
      audioElRef.current = null;
    }
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    if (lipRafRef.current) {
      cancelAnimationFrame(lipRafRef.current);
      lipRafRef.current = null;
    }
    echoCooldownUntilRef.current = performance.now() + 260;
    setIsSpeaking(false);
    setLipSync({ open: 0, wide: 0, round: 0 });
  }, [ttsSupported]);

  const stopMic = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsMicOn(false);
    setIsVadSpeech(false);
    setMicAmplitude(0);
    setInterimText("");
    setSilenceProgress(0);
  }, []);

  const resetDraftBuffer = useCallback(() => {
    transcriptBufferRef.current = "";
    lastSpeechAtRef.current = 0;
    setSilenceProgress(0);
    setInterimText("");
  }, []);

  const startMic = useCallback(
    async (onTranscriptChunk) => {
      unlockAudio();
      if (!navigator.mediaDevices?.getUserMedia) {
        setSttError("Microphone access unavailable in this browser. Type your response below.");
        return;
      }
      setSttError("");
      stopMic();

      try {
        const audioConstraint = selectedMicId
          ? { deviceId: { exact: selectedMicId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
          : { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
        streamRef.current = stream;
        refreshDevices();

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        audioCtxRef.current = ctx;

        const timeBuf = new Float32Array(analyser.fftSize);
        let noiseFloor = 0.012;

        const vadLoop = () => {
          if (!audioCtxRef.current) return;
          analyser.getFloatTimeDomainData(timeBuf);
          let sumSq = 0;
          for (let i = 0; i < timeBuf.length; i += 1) {
            sumSq += timeBuf[i] * timeBuf[i];
          }
          const rms = Math.sqrt(sumSq / timeBuf.length);
          if (!isSpeakingRef.current) {
            noiseFloor = noiseFloor * 0.97 + Math.min(rms, 0.05) * 0.03;
          }
          const amp = Math.min(1, rms * 4.5);
          setMicAmplitude(amp);

          const now = performance.now();
          const speechDetected = rms > Math.max(0.022, noiseFloor * 2.1);
          setIsVadSpeech(!isSpeakingRef.current && speechDetected);

          if (speechDetected) {
            if (!vadStreakStartRef.current) vadStreakStartRef.current = now;
            if (!isSpeakingRef.current && transcriptBufferRef.current.trim()) {
              lastSpeechAtRef.current = now;
            }
            // Deliberate high-threshold barge-in so speaker echo doesn't self-interrupt
            if (
              isSpeakingRef.current &&
              bargeInRef.current &&
              rms > Math.max(0.075, noiseFloor * 4.8) &&
              now - vadStreakStartRef.current > 320
            ) {
              stopSpeaking();
              if (onInterruptRef.current) onInterruptRef.current();
            }
          } else {
            vadStreakStartRef.current = 0;
          }

          if (
            handsFreeRef.current &&
            !isSpeakingRef.current &&
            transcriptBufferRef.current.trim().length > 2 &&
            lastSpeechAtRef.current > 0
          ) {
            const silentMs = now - lastSpeechAtRef.current;
            const prog = Math.min(1, silentMs / silenceDelayMs);
            setSilenceProgress(prog);
            if (silentMs >= silenceDelayMs) {
              const readyText = transcriptBufferRef.current.trim();
              transcriptBufferRef.current = "";
              lastSpeechAtRef.current = 0;
              setSilenceProgress(0);
              setInterimText("");
              if (onAutoSubmitRef.current && readyText) {
                onAutoSubmitRef.current(readyText);
              }
            }
          } else {
            setSilenceProgress(0);
          }

          rafRef.current = requestAnimationFrame(vadLoop);
        };
        rafRef.current = requestAnimationFrame(vadLoop);

        if (SpeechRecognition) {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = voiceLocale || "en-IN";

          rec.onresult = (event) => {
            // Self-echo protection: ignore recognition events while AI speaks or right after TTS
            if (isSpeakingRef.current || performance.now() < echoCooldownUntilRef.current) {
              return;
            }
            let interim = "";
            let finalized = "";
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const chunk = event.results[i][0].transcript;
              if (event.results[i].isFinal) {
                finalized += `${chunk} `;
              } else {
                interim += chunk;
              }
            }
            if (interim || finalized) {
              lastSpeechAtRef.current = performance.now();
            }
            setInterimText(interim);
            if (finalized.trim()) {
              transcriptBufferRef.current = `${transcriptBufferRef.current} ${finalized.trim()}`.trim();
              if (onTranscriptChunk) onTranscriptChunk(finalized.trim());
            }
          };

          rec.onerror = (ev) => {
            if (ev.error !== "aborted" && ev.error !== "no-speech") {
              setSttError(`Speech recognition notice: ${ev.error}`);
            }
          };

          rec.onend = () => {
            if (streamRef.current && recognitionRef.current === rec) {
              try {
                rec.start();
              } catch {}
            }
          };

          rec.start();
          recognitionRef.current = rec;
        } else {
          setSttError("Web Speech STT is unavailable in this browser; VAD & text entry remain active.");
        }

        setIsMicOn(true);
      } catch (err) {
        setSttError(
          err?.name === "NotAllowedError"
            ? "Microphone permission was declined. You can type your answers below."
            : "Could not initialize microphone stream."
        );
      }
    },
    [SpeechRecognition, refreshDevices, selectedMicId, silenceDelayMs, stopMic, stopSpeaking, unlockAudio, voiceLocale]
  );

  const pickVoice = useCallback(() => {
    const list = voicesReady.length ? voicesReady : window.speechSynthesis.getVoices();
    const targetLoc = (voiceLocale || "en-IN").toLowerCase();
    const localeMatches = list.filter((v) => v.lang.toLowerCase() === targetLoc);
    const enList = localeMatches.length ? localeMatches : list.filter((v) => v.lang.startsWith("en"));

    const maleRegex = /prabhat|ravi|david|mark|george|daniel|guy|ryan|alex|male/i;
    const femaleRegex = /neerja|heera|aria|jenny|zira|samantha|victoria|sonia|libby|female/i;
    const genderRegex = voiceGender === "male" ? maleRegex : femaleRegex;

    return (
      enList.find((v) => genderRegex.test(v.name)) ||
      enList.find((v) => /google|natural|microsoft/i.test(v.name)) ||
      enList[0] ||
      null
    );
  }, [voiceGender, voiceLocale, voicesReady]);

  const speakWithNeuralBackend = useCallback(
    async (text, token, onDone) => {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "") || "/api";
      const jwt = getStoredToken();
      const llm = getSessionLlmConfig();
      const headers = { "Content-Type": "application/json" };
      if (jwt) headers.Authorization = `Bearer ${jwt}`;
      if (llm?.apiKey) headers["X-LLM-Api-Key"] = llm.apiKey;
      if (llm?.provider) headers["X-LLM-Provider"] = llm.provider;

      const resp = await fetch(`${apiBase}/avatars/tts`, {
        method: "POST",
        headers,
        body: JSON.stringify({ text, voice_gender: voiceGender }),
      });
      if (!resp.ok) throw new Error("Neural TTS unavailable");
      const blob = await resp.blob();
      if (speakTokenRef.current !== token) return;

      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioElRef.current = audio;

      const Ctx = window.AudioContext || window.webkitAudioContext;
      const actx = new Ctx();
      const src = actx.createMediaElementSource(audio);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyser.connect(actx.destination);
      const buf = new Uint8Array(analyser.frequencyBinCount);

      audio.onplay = () => {
        setIsSpeaking(true);
        const loop = () => {
          if (speakTokenRef.current !== token) {
            actx.close().catch(() => {});
            return;
          }
          analyser.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / (buf.length * 255);
          const open = Math.min(1, avg * 3.4);
          setLipSync({ open, wide: open * 0.45, round: open * 0.25 });
          lipRafRef.current = requestAnimationFrame(loop);
        };
        lipRafRef.current = requestAnimationFrame(loop);
      };
      audio.onended = () => {
        URL.revokeObjectURL(url);
        actx.close().catch(() => {});
        if (lipRafRef.current) cancelAnimationFrame(lipRafRef.current);
        echoCooldownUntilRef.current = performance.now() + 300;
        setIsSpeaking(false);
        setLipSync({ open: 0, wide: 0, round: 0 });
        if (speakTokenRef.current === token && onDone) onDone();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        actx.close().catch(() => {});
        setIsSpeaking(false);
      };
      await audio.play();
    },
    [voiceGender]
  );

  const speak = useCallback(
    async (text, onDone) => {
      if (!ttsEnabled || !text) {
        if (onDone) onDone();
        return;
      }
      stopSpeaking();
      const token = ++speakTokenRef.current;

      if (neuralTtsEnabled) {
        try {
          await speakWithNeuralBackend(text, token, onDone);
          return;
        } catch {
          // Fall back cleanly to browser Web Speech TTS
        }
      }

      if (!ttsSupported) {
        if (onDone) onDone();
        return;
      }

      const sentences = splitSentences(text);
      const selectedVoice = pickVoice();

      const speakSentenceAt = (idx) => {
        if (speakTokenRef.current !== token) return;
        if (idx >= sentences.length) {
          if (ttsKeepAliveRef.current) {
            clearInterval(ttsKeepAliveRef.current);
            ttsKeepAliveRef.current = null;
          }
          if (lipRafRef.current) cancelAnimationFrame(lipRafRef.current);
          echoCooldownUntilRef.current = performance.now() + 320;
          setIsSpeaking(false);
          setLipSync({ open: 0, wide: 0, round: 0 });
          if (onDone) onDone();
          return;
        }

        const chunk = sentences[idx];
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.rate = ttsRate;
        utter.pitch = voiceGender === "male" ? 0.92 : 1.04;
        utter.lang = voiceLocale || "en-IN";
        if (selectedVoice) utter.voice = selectedVoice;

        const words = chunk.split(/\s+/).filter(Boolean);
        let estIndex = 0;

        utter.onstart = () => {
          if (speakTokenRef.current !== token) return;
          setSpeechBlocked(false);
          setAudioUnlocked(true);
          setIsSpeaking(true);
          const startT = performance.now();

          if (lipRafRef.current) cancelAnimationFrame(lipRafRef.current);
          const animateLips = () => {
            if (speakTokenRef.current !== token) return;
            const now = performance.now();
            if (now - lastBoundaryAtRef.current > 190) {
              const w = words[estIndex % Math.max(1, words.length)] || "";
              estIndex += 1;
              const pulse = 0.55 + 0.45 * Math.abs(Math.sin((now - startT) * 0.017));
              const base = classifyViseme(w);
              targetVisemeRef.current = {
                open: base.open * pulse,
                wide: base.wide * pulse,
                round: base.round * pulse,
              };
            }
            setLipSync((prev) => ({
              open: prev.open + (targetVisemeRef.current.open - prev.open) * 0.45,
              wide: prev.wide + (targetVisemeRef.current.wide - prev.wide) * 0.45,
              round: prev.round + (targetVisemeRef.current.round - prev.round) * 0.45,
            }));
            lipRafRef.current = requestAnimationFrame(animateLips);
          };
          lipRafRef.current = requestAnimationFrame(animateLips);
        };

        utter.onboundary = (ev) => {
          if (speakTokenRef.current !== token) return;
          lastBoundaryAtRef.current = performance.now();
          const slice = chunk.slice(ev.charIndex, ev.charIndex + (ev.charLength || 6));
          targetVisemeRef.current = classifyViseme(slice);
        };

        utter.onend = () => {
          if (speakTokenRef.current !== token) return;
          setTimeout(() => speakSentenceAt(idx + 1), 90);
        };

        utter.onerror = (ev) => {
          if (speakTokenRef.current !== token) return;
          if (ev.error === "not-allowed" || ev.error === "audio-busy") {
            setSpeechBlocked(true);
            setIsSpeaking(false);
            setLipSync({ open: 0, wide: 0, round: 0 });
            return;
          }
          setTimeout(() => speakSentenceAt(idx + 1), 50);
        };

        window.speechSynthesis.speak(utter);
      };

      // Chromium cancel() -> speak() race fix: short 65ms delay + keep-alive resume
      speakTimerRef.current = setTimeout(() => {
        if (speakTokenRef.current !== token) return;
        if (ttsKeepAliveRef.current) clearInterval(ttsKeepAliveRef.current);
        ttsKeepAliveRef.current = setInterval(() => {
          if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        }, 10000);
        speakSentenceAt(0);
      }, 65);
    },
    [neuralTtsEnabled, pickVoice, speakWithNeuralBackend, stopSpeaking, ttsEnabled, ttsRate, ttsSupported, voiceGender, voiceLocale]
  );

  useEffect(() => {
    return () => {
      stopMic();
      stopSpeaking();
    };
  }, [stopMic, stopSpeaking]);

  return {
    sttSupported,
    ttsSupported,
    audioUnlocked,
    speechBlocked,
    unlockAudio,
    isMicOn,
    isVadSpeech,
    micAmplitude,
    interimText,
    sttError,
    silenceProgress,
    isSpeaking,
    ttsEnabled,
    setTtsEnabled,
    ttsRate,
    setTtsRate,
    voiceLocale,
    setVoiceLocale,
    lipSync,
    devices,
    selectedMicId,
    setSelectedMicId,
    selectedCamId,
    setSelectedCamId,
    refreshDevices,
    startMic,
    stopMic,
    speak,
    stopSpeaking,
    resetDraftBuffer,
  };
}
