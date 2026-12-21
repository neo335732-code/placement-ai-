import { useCallback, useEffect, useRef, useState } from "react";

const SAMPLE_W = 96;
const SAMPLE_H = 72;

function clampScore(v) {
  return Math.round(Math.max(0, Math.min(100, v)));
}

function isSkinPixel(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 42 && cb >= 75 && cb <= 132 && cr >= 131 && cr <= 178;
}

/**
 * Browser-local computer vision telemetry analyzer for live webcam frames.
 * Samples frames onto an offscreen canvas in browser memory only (no frames stored or uploaded).
 * Computes real mathematical metrics for Lighting Clarity, Framing/Presence, Head Eye-Line Symmetry,
 * and Posture Stability whenever webcam access is explicitly active.
 */
export function useBodyLanguageAnalyzer({ videoRef, enabled }) {
  const canvasRef = useRef(null);
  const prevLumaRef = useRef(null);
  const historyRef = useRef([]);
  const enabledEverRef = useRef(false);

  const [metrics, setMetrics] = useState({
    active: false,
    sampleCount: 0,
    overallVisualScore: 0,
    postureStability: 0,
    framingPresence: 0,
    eyeAlignment: 0,
    lightingClarity: 0,
    faceDetectedRatio: 0,
    postureLabel: "Camera Off",
    framingLabel: "Camera Off",
    lightingLabel: "Camera Off",
    liveTip: "Enable camera if you want live body language & posture coaching.",
  });

  if (enabled) enabledEverRef.current = true;

  useEffect(() => {
    if (!enabled) {
      prevLumaRef.current = null;
      setMetrics((prev) => ({
        ...prev,
        active: false,
        postureLabel: prev.sampleCount > 0 ? prev.postureLabel : "Camera Off",
      }));
      return undefined;
    }

    if (!canvasRef.current) {
      const c = document.createElement("canvas");
      c.width = SAMPLE_W;
      c.height = SAMPLE_H;
      canvasRef.current = c;
    }

    const interval = setInterval(() => {
      const videoEl = videoRef.current;
      if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth) return;

      const ctx = canvasRef.current.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(videoEl, 0, 0, SAMPLE_W, SAMPLE_H);

      let frame;
      try {
        frame = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
      } catch {
        return;
      }

      const lumaPlane = new Float32Array(SAMPLE_W * SAMPLE_H);
      let portraitLumaSum = 0;
      let portraitPixels = 0;

      let skinCount = 0;
      let skinSumX = 0;
      let skinSumY = 0;
      let leftSkin = 0;
      let rightSkin = 0;

      for (let y = 0; y < SAMPLE_H; y += 1) {
        for (let x = 0; x < SAMPLE_W; x += 1) {
          const idx = (y * SAMPLE_W + x) * 4;
          const r = frame[idx];
          const g = frame[idx + 1];
          const b = frame[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          lumaPlane[y * SAMPLE_W + x] = lum;

          if (x >= 18 && x <= 78 && y >= 6 && y <= 62) {
            portraitLumaSum += lum;
            portraitPixels += 1;

            if (isSkinPixel(r, g, b)) {
              skinCount += 1;
              skinSumX += x;
              skinSumY += y;
              if (x < SAMPLE_W / 2) leftSkin += 1;
              else rightSkin += 1;
            }
          }
        }
      }

      const meanLuma = portraitPixels > 0 ? portraitLumaSum / portraitPixels : 0;
      // Ideal front-lit webcam range ~ 90..178
      let lightingClarity = 100;
      let lightingLabel = "Balanced Lighting";
      if (meanLuma < 85) {
        lightingClarity = clampScore((meanLuma / 85) * 85);
        lightingLabel = "Low Light (Brighten Front)";
      } else if (meanLuma > 195) {
        lightingClarity = clampScore(100 - ((meanLuma - 195) / 60) * 55);
        lightingLabel = "Overexposed / Backlit";
      } else {
        lightingClarity = clampScore(88 + (1 - Math.abs(meanLuma - 134) / 60) * 12);
      }

      // Subject framing & presence
      const roiArea = (78 - 18 + 1) * (62 - 6 + 1);
      const skinRatio = skinCount / roiArea;
      const faceDetected = skinRatio >= 0.015;

      let framingPresence = 25;
      let eyeAlignment = 30;
      let framingLabel = "Subject Not Clearly Framed";

      if (faceDetected) {
        const cx = skinSumX / skinCount / SAMPLE_W; // 0..1
        const cy = skinSumY / skinCount / SAMPLE_H; // 0..1
        const dx = Math.abs(cx - 0.5);
        const dyIdeal = Math.abs(cy - 0.39); // upper-third rule for eye line

        framingPresence = clampScore(100 - dx * 210 - dyIdeal * 140);
        if (dx > 0.14) {
          framingLabel = cx < 0.5 ? "Shift Slightly Right" : "Shift Slightly Left";
        } else if (cy > 0.56) {
          framingLabel = "Raise Camera / Sit Taller";
        } else if (cy < 0.22) {
          framingLabel = "Lower Camera Slightly";
        } else {
          framingLabel = "Well Centered";
        }

        // Left/right facial balance + vertical eye-line checks approximate camera engagement
        const balance =
          skinCount > 0 ? 1 - Math.abs(leftSkin - rightSkin) / Math.max(1, skinCount) : 0;
        eyeAlignment = clampScore(68 * balance + 32 * Math.max(0, 1 - dyIdeal * 2.4));
      }

      // Temporal motion energy for Posture Stability
      let mad = 2.0;
      if (prevLumaRef.current) {
        let diffSum = 0;
        for (let i = 0; i < lumaPlane.length; i += 1) {
          diffSum += Math.abs(lumaPlane[i] - prevLumaRef.current[i]);
        }
        mad = diffSum / lumaPlane.length;
      }
      prevLumaRef.current = lumaPlane;

      let postureStability = 88;
      let postureLabel = "Composed & Steady";
      if (!faceDetected && mad < 0.4) {
        postureStability = 35;
        postureLabel = "No Presence in Frame";
      } else if (mad > 11) {
        postureStability = clampScore(95 - (mad - 11) * 4.5);
        postureLabel = "Excessive Sway / Movement";
      } else if (mad > 6.5) {
        postureStability = clampScore(94 - (mad - 6.5) * 3.0);
        postureLabel = "Active Gestures";
      } else {
        postureStability = clampScore(88 + (1 - Math.abs(mad - 2.4) / 4.5) * 10);
      }

      const overallVisualScore = clampScore(
        0.30 * postureStability +
          0.25 * framingPresence +
          0.25 * eyeAlignment +
          0.20 * lightingClarity
      );

      let liveTip = "Strong posture, framing, and studio lighting.";
      if (!faceDetected) {
        liveTip = "Ensure your face and upper shoulders stay visible inside the camera tile.";
      } else if (lightingClarity < 65) {
        liveTip = "Face looks dim or backlit—add light in front of you for clearer visibility.";
      } else if (framingPresence < 68) {
        liveTip = `${framingLabel} to align cleanly with the interviewer's eye line.`;
      } else if (postureStability < 68) {
        liveTip = "Keep shoulders steady and avoid rapid swaying while explaining.";
      }

      const sample = {
        lightingClarity,
        framingPresence,
        eyeAlignment,
        postureStability,
        faceDetected: faceDetected ? 1 : 0,
        overallVisualScore,
      };
      historyRef.current.push(sample);
      if (historyRef.current.length > 600) {
        historyRef.current.shift();
      }

      setMetrics({
        active: true,
        sampleCount: historyRef.current.length,
        overallVisualScore,
        postureStability,
        framingPresence,
        eyeAlignment,
        lightingClarity,
        faceDetectedRatio: Math.round(
          (historyRef.current.reduce((s, x) => s + x.faceDetected, 0) /
            historyRef.current.length) *
            100
        ),
        postureLabel,
        framingLabel,
        lightingLabel,
        liveTip,
      });
    }, 260);

    return () => clearInterval(interval);
  }, [enabled, videoRef]);

  const resetVisualMetrics = useCallback(() => {
    historyRef.current = [];
    prevLumaRef.current = null;
    enabledEverRef.current = Boolean(enabled);
  }, [enabled]);

  const getSessionSummary = useCallback(() => {
    const samples = historyRef.current;
    if (!samples.length && !enabledEverRef.current) {
      return {
        camera_enabled: false,
        samples_analyzed: 0,
        analysis_method: "browser_local_pixel_cv_telemetry",
        privacy_note:
          "Webcam was not enabled during this interview; no visual body-language metrics recorded.",
      };
    }
    if (!samples.length) {
      return {
        camera_enabled: true,
        samples_analyzed: 0,
        analysis_method: "browser_local_pixel_cv_telemetry",
        overall_visual_score: 0,
        privacy_note:
          "Camera was enabled briefly without captured frames; no body-language metrics computed.",
      };
    }

    const avg = (key) =>
      Math.round((samples.reduce((s, x) => s + x[key], 0) / samples.length) * 10) / 10;

    const posture = avg("postureStability");
    const framing = avg("framingPresence");
    const eye = avg("eyeAlignment");
    const lighting = avg("lightingClarity");
    const faceRatio = Math.round(
      (samples.reduce((s, x) => s + x.faceDetected, 0) / samples.length) * 100
    );
    const overall = avg("overallVisualScore");

    const strengths = [];
    const improvements = [];
    if (posture >= 75) strengths.push("Steady, composed upper-body interview posture");
    else improvements.push("Minimize rapid shoulder sway and keep posture anchored");

    if (framing >= 75 && faceRatio >= 80) strengths.push("Consistent centered camera framing");
    else improvements.push("Keep face centered in upper-middle third of webcam frame");

    if (eye >= 75) strengths.push("Consistent webcam eye-line symmetry and engagement");
    else improvements.push("Look directly toward the webcam lens rather than off-screen");

    if (lighting >= 75) strengths.push("Clear front studio lighting visibility");
    else improvements.push("Position a soft light source in front of your face to improve clarity");

    return {
      camera_enabled: true,
      analysis_method: "browser_local_pixel_cv_telemetry",
      samples_analyzed: samples.length,
      duration_tracked_seconds: Math.round(samples.length * 0.26),
      overall_visual_score: overall,
      posture_stability: posture,
      framing_presence: framing,
      eye_camera_alignment: eye,
      lighting_clarity: lighting,
      face_detected_ratio: faceRatio,
      strengths: strengths.length ? strengths : ["Completed visual camera presence session"],
      improvements: improvements.length
        ? improvements
        : ["Maintain calm breathing and natural conversational nods"],
      privacy_note:
        "Computed locally in browser from live webcam pixels (posture motion, skin-centroid framing, luma symmetry, lighting); zero video frames uploaded or saved.",
    };
  }, []);

  return { metrics, resetVisualMetrics, getSessionSummary };
}
