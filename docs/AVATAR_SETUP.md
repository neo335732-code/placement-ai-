# PLACEMENT AI — Photorealistic Real-Time Human Interviewer & 5-Layer Architecture Setup

## 5-Layer Real-Time Architecture Separation

PLACEMENT AI cleanly separates all five conversational systems so providers can be swapped independently while keeping every API secret strictly inside `backend/.env`:

1. **AI Conversation Engine (`backend/app/ai_engine/`)**
   - Resume-grounded question generation, conversational context memory, adaptive difficulty, and natural reactions (`PlacementAIEngine` via Gemini, OpenAI, or OpenAI-compatible endpoints).
2. **Speech Recognition (`frontend/src/hooks/useConversationalVoice.js`)**
   - Real-time candidate speech-to-text, Web Audio ambient RMS noise-floor calibration, hands-free end-of-turn auto-submit (`1.9s`), self-echo gating, and candidate barge-in interruption.
3. **Text-to-Speech (`backend/app/api/avatars.py -> POST /api/avatars/tts`)**
   - Optional ElevenLabs (`eleven_turbo_v2_5`) or OpenAI (`tts-1`) neural speech streaming with Web Audio `AnalyserNode` RMS lip-sync; automatically uses browser Web Speech TTS when keys are unconfigured.
4. **Real-Time Photorealistic Human Video (`backend/app/services/avatar_provider.py` + `frontend/src/components/interview/AvatarVideoStage.jsx`)**
   - Provider-independent adapter (`AvatarProvider`) supporting:
     - **Tavus CVI (Recommended Primary)**: Daily WebRTC real-time conversational video with Phoenix lip-sync, eye contact, blinking, gestures, and full-duplex barge-in (`POST https://tavusapi.com/v2/conversations`).
     - **HeyGen LiveAvatar**: WebRTC/LiveKit real-time streaming avatar (`POST https://api.liveavatar.com/v1/sessions/token` -> `POST /v1/sessions/start`).
     - **D-ID Agents Streams**: Native browser `RTCPeerConnection` SDP + ICE trickling (`POST /agents/{id}/streams`, `/sdp`, `/ice`).
     - **Transparent Demo Fallback (`Fallback3DHumanProvider`)**: When external video API keys are unset, activates the Three.js corporate Indian male HR fallback (navy-blue formal suit + white shirt) and labels the viewport transparently as non-photorealistic demo fallback.
5. **Interview Evaluation Engine (`backend/app/ai_engine/engine.py`, `backend/app/api/reports.py`)**
   - Evaluates responses on Technical Accuracy (35%), Relevance (25%), Completeness (20%), Clarity (10%), and Problem-Solving (10%), tracks misconceptions, builds 7-day coaching roadmaps, and exports PDF reports.

---

## Enabling Real-Time Photorealistic Human Video

Never place provider keys in `frontend/` files. Add credentials strictly in `backend/.env`:

### Option 1: Tavus CVI (Full-Duplex WebRTC Conversation)
```env
AVATAR_PROVIDER="tavus"
TAVUS_API_KEY="your_tavus_api_key"
# Optional: create a PAL or Replica representing your Indian male HR interviewer in Tavus Studio
TAVUS_PAL_ID=""
TAVUS_REPLICA_ID="r4b03c679d42"
```

### Option 2: D-ID Agents Streams (Native WebRTC SDP + ICE)
```env
AVATAR_PROVIDER="did"
DID_API_KEY="your_api_user:your_api_secret"
DID_AGENT_ID="agt_your_agent_id"
```

### Option 3: HeyGen LiveAvatar (LiveKit WebRTC)
```env
AVATAR_PROVIDER="heygen"
HEYGEN_API_KEY="your_heygen_api_key"
HEYGEN_AVATAR_ID="your_liveavatar_id"
HEYGEN_VOICE_ID=""
```
*(When using HeyGen LiveKit transport in production frontend, install `@heygen/liveavatar-web-sdk` / `livekit-client` to mount `livekit_url` and `livekit_client_token` returned by `POST /api/avatars/sessions`.)*

### Optional Neural Cloud Voice (Upgrade over browser TTS)
```env
ELEVENLABS_API_KEY="your_elevenlabs_key"
# OR rely on OPENAI_API_KEY for OpenAI tts-1 neural speech
```
