import { useEffect, useRef, useState } from "react";
import { ShieldAlert, Video } from "lucide-react";
import HumanInterviewer3D from "./HumanInterviewer3D";
import { api } from "../../services/api";

/**
 * Renders the Live Human Interviewer viewport:
 * 1. Real-time photorealistic WebRTC stream (Tavus CVI Daily room, D-ID native WebRTC with ICE trickling,
 *    or HeyGen LiveAvatar LiveKit session) when credentials are configured on the backend.
 * 2. Articulated corporate Indian Male HR executive fallback (transparently labeled non-photorealistic demo fallback).
 */
export default function AvatarVideoStage({
  avatarSession,
  profileId = "male-hr",
  profileMeta,
  interviewState = "idle",
  emotion = "attentive",
  lipSync = { open: 0, wide: 0, round: 0 },
  studentAmplitude = 0,
}) {
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const [webrtcStatus, setWebrtcStatus] = useState("idle");
  const [webrtcError, setWebrtcError] = useState("");

  useEffect(() => {
    if (!avatarSession || avatarSession.mode !== "webrtc_photorealistic") return undefined;

    if (avatarSession.provider === "did" && avatarSession.offer) {
      let cancelled = false;
      const startDidWebRtc = async () => {
        setWebrtcStatus("connecting");
        try {
          const pc = new RTCPeerConnection({
            iceServers: avatarSession.ice_servers || [{ urls: "stun:stun.l.google.com:19302" }],
          });
          pcRef.current = pc;

          pc.onicecandidate = (event) => {
            if (!event.candidate || cancelled) return;
            api
              .post(`/avatars/sessions/${avatarSession.stream_id}/ice`, {
                candidate: event.candidate.candidate,
                sdp_mid: event.candidate.sdpMid,
                sdp_m_line_index: event.candidate.sdpMLineIndex,
                provider_session_id: avatarSession.provider_session_id || "",
              })
              .catch(() => {});
          };

          pc.ontrack = (event) => {
            if (remoteVideoRef.current && event.streams?.[0]) {
              remoteVideoRef.current.srcObject = event.streams[0];
              setWebrtcStatus("connected");
            }
          };

          await pc.setRemoteDescription(new RTCSessionDescription(avatarSession.offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          if (!cancelled) {
            await api.post(`/avatars/sessions/${avatarSession.stream_id}/sdp`, {
              answer,
              provider_session_id: avatarSession.provider_session_id || "",
            });
          }
        } catch (err) {
          if (!cancelled) {
            setWebrtcError(err.message || "WebRTC connection failed; using interactive executive fallback.");
            setWebrtcStatus("error");
          }
        }
      };

      startDidWebRtc();
      return () => {
        cancelled = true;
        if (pcRef.current) {
          pcRef.current.close();
          pcRef.current = null;
        }
      };
    }
    return undefined;
  }, [avatarSession]);

  const showTavus =
    avatarSession?.mode === "webrtc_photorealistic" &&
    avatarSession?.provider === "tavus" &&
    avatarSession?.conversation_url;

  const showDidVideo =
    avatarSession?.mode === "webrtc_photorealistic" &&
    avatarSession?.provider === "did" &&
    webrtcStatus !== "error";

  const showHeyGenNotice =
    avatarSession?.mode === "webrtc_photorealistic" &&
    avatarSession?.provider === "heygen" &&
    avatarSession?.livekit_url;

  const stateBadgeColors = {
    idle: "bg-[#1B1F25]/90 text-[#9CA3AF] border-white/15",
    speaking: "bg-[#1B1F25]/92 text-[#F6A33B] border-[#F6A33B]/55",
    responding: "bg-[#1B1F25]/92 text-[#F6A33B] border-[#F6A33B]/55",
    listening: "bg-[#1B1F25]/92 text-emerald-300 border-emerald-400/55",
    thinking: "bg-[#1B1F25]/92 text-[#9D8CFF] border-[#9D8CFF]/55",
    processing: "bg-[#1B1F25]/92 text-[#9D8CFF] border-[#9D8CFF]/55",
    interrupted: "bg-amber-500/25 text-amber-300 border-amber-400/50",
    completed: "bg-emerald-500/25 text-emerald-300 border-emerald-400/50",
  };

  const emotionBadgeColors = {
    disapproving: "bg-[#141416]/92 text-rose-300 border-rose-400/65",
    serious: "bg-[#141416]/90 text-rose-300 border-rose-400/55",
    corrective: "bg-amber-500/25 text-amber-200 border-amber-400/50",
    concerned: "bg-amber-500/25 text-amber-200 border-amber-400/50",
    skeptical: "bg-amber-500/20 text-amber-200 border-amber-400/45",
    approving: "bg-emerald-500/25 text-emerald-200 border-emerald-400/50",
    encouraging: "bg-[#141416]/90 text-emerald-300 border-emerald-400/60",
  };

  const badgeStyle =
    emotionBadgeColors[emotion] || stateBadgeColors[interviewState] || stateBadgeColors.idle;

  return (
    <div className="relative w-full h-full min-h-[430px] rounded-3xl overflow-hidden border border-white/15 bg-[#1B1F25]">
      {showTavus ? (
        <iframe
          src={avatarSession.conversation_url}
          title="Tavus Photorealistic AI Interviewer"
          allow="camera; microphone; autoplay; display-capture"
          className="w-full h-full min-h-[430px] border-0"
        />
      ) : showDidVideo ? (
        <div className="relative w-full h-full min-h-[430px] bg-black flex items-center justify-center">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          {webrtcStatus !== "connected" && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1B1F25]/90 text-xs text-[#F6A33B]">
              Connecting Photorealistic WebRTC Stream...
            </div>
          )}
        </div>
      ) : (
        <HumanInterviewer3D
          profileId={profileId}
          interviewState={interviewState}
          emotion={emotion}
          lipSync={lipSync}
          studentAmplitude={studentAmplitude}
        />
      )}

      {/* Top Overlay: Interviewer Nameplate & Live State */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#1B1F25]/90 backdrop-blur-md border border-[#F6A33B]/30">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div>
            <p className="text-xs font-bold text-white leading-tight">
              {profileMeta?.name || "Vikram Menon"}
            </p>
            <p className="text-[10px] text-zinc-300 leading-tight">
              {profileMeta?.role || "Senior HR Director"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-mono uppercase px-3 py-1.5 rounded-full border backdrop-blur-md transition-colors duration-300 ${badgeStyle}`}
          >
            {interviewState} · {emotion}
          </span>
        </div>
      </div>

      {/* Bottom Transparency Banner when running local 3D Fallback or HeyGen LiveKit Token */}
      {!showTavus && !showDidVideo && (
        <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1B1F25]/90 backdrop-blur-md border border-[#F6A33B]/25 text-[11px] text-zinc-200">
            {webrtcError ? (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                <span>{webrtcError}</span>
              </>
            ) : showHeyGenNotice ? (
              <>
                <Video className="w-3.5 h-3.5 text-emerald-300" />
                <span>
                  HeyGen LiveAvatar LiveKit token ready (`{avatarSession.stream_id}`). Install{" "}
                  <code className="text-[#F6A33B]">@heygen/liveavatar-web-sdk</code> for WebRTC video mounting.
                </span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-[#F6A33B]" />
                <span>
                  Demo Fallback Mode (Interactive Executive Rig — Not Photorealistic Video) · Configure{" "}
                  <code className="text-[#F6A33B]">TAVUS_API_KEY</code>,{" "}
                  <code className="text-[#F6A33B]">DID_API_KEY</code> or{" "}
                  <code className="text-[#F6A33B]">HEYGEN_API_KEY</code> for Real-Time Human Video
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
