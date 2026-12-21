from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Response
import httpx
from pydantic import BaseModel

from app.core.config import get_settings
from app.core.deps import get_current_user, get_llm_override_headers
from app.models import User
from app.services.avatar_provider import (
    AVATAR_PROVIDER_COMPARISON,
    INTERVIEWER_PERSONALITIES,
    INTERVIEWER_PROFILES,
    AvatarProviderError,
    get_personality_by_id,
    get_profile_by_id,
    resolve_avatar_provider,
)

router = APIRouter(prefix="/avatars", tags=["Live Human AI Avatar"])


class AvatarSessionCreateRequest(BaseModel):
    session_id: str = "demo"
    profile_id: str = "male-hr"
    personality_id: str = "hr"
    role_title: str = "Full Stack Developer"
    company_name: str = ""
    resume_summary: str = ""


class AvatarSdpRequest(BaseModel):
    answer: dict[str, Any]
    provider_session_id: str = ""


class AvatarIceRequest(BaseModel):
    candidate: str
    sdp_mid: str | None = None
    sdp_m_line_index: int | None = None
    provider_session_id: str = ""


class AvatarSpeakRequest(BaseModel):
    text: str
    provider_session_id: str = ""


@router.get("/profiles")
def list_avatar_profiles(current_user: User = Depends(get_current_user)):
    provider = resolve_avatar_provider()
    return {
        "active_provider": provider.provider_name,
        "photorealistic_configured": provider.is_configured(),
        "supported_providers": ["tavus", "did", "heygen"],
        "provider_comparison": AVATAR_PROVIDER_COMPARISON,
        "profiles": INTERVIEWER_PROFILES,
        "personalities": list(INTERVIEWER_PERSONALITIES.values()),
    }


@router.post("/sessions")
async def create_avatar_session(
    payload: AvatarSessionCreateRequest,
    current_user: User = Depends(get_current_user),
):
    provider = resolve_avatar_provider()
    profile = get_profile_by_id(payload.profile_id)
    personality = get_personality_by_id(payload.personality_id)

    system_prompt = (
        f"You are {profile['name']}, {profile['role']} conducting a live campus placement interview "
        f"for {payload.role_title} ({payload.company_name or 'General Tech'}).\n"
        f"Personality: {personality['label']} — {personality['prompt_guidance']}\n"
        f"Candidate Resume Context: {payload.resume_summary[:1500]}"
    )

    try:
        res = await provider.create_session(
            profile=profile,
            personality=personality,
            system_prompt=system_prompt,
            session_id=payload.session_id,
        )
        return res
    except AvatarProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/sessions/{stream_id}/sdp")
async def exchange_avatar_sdp(
    stream_id: str,
    payload: AvatarSdpRequest,
    current_user: User = Depends(get_current_user),
):
    provider = resolve_avatar_provider()
    try:
        return await provider.exchange_sdp(stream_id, payload.answer, payload.provider_session_id)
    except AvatarProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/sessions/{stream_id}/ice")
async def exchange_avatar_ice(
    stream_id: str,
    payload: AvatarIceRequest,
    current_user: User = Depends(get_current_user),
):
    provider = resolve_avatar_provider()
    try:
        return await provider.exchange_ice(
            stream_id,
            payload.candidate,
            payload.sdp_mid,
            payload.sdp_m_line_index,
            payload.provider_session_id,
        )
    except AvatarProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/sessions/{stream_id}/speak")
async def avatar_speak(
    stream_id: str,
    payload: AvatarSpeakRequest,
    current_user: User = Depends(get_current_user),
):
    provider = resolve_avatar_provider()
    try:
        return await provider.speak(stream_id, payload.text, payload.provider_session_id)
    except AvatarProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.delete("/sessions/{stream_id}")
async def close_avatar_session(
    stream_id: str,
    provider_session_id: str = "",
    current_user: User = Depends(get_current_user),
):
    provider = resolve_avatar_provider()
    return await provider.close_session(stream_id, provider_session_id)


class NeuralTTSRequest(BaseModel):
    text: str
    voice_gender: str = "male"


@router.post("/tts")
async def synthesize_neural_speech(
    payload: NeuralTTSRequest,
    current_user: User = Depends(get_current_user),
    llm_headers: dict = Depends(get_llm_override_headers),
):
    """Synthesizes natural MP3 speech via ElevenLabs or OpenAI TTS when credentials are configured."""
    settings = get_settings()
    clean_text = payload.text.strip()[:1500]
    if not clean_text:
        raise HTTPException(status_code=400, detail="Text is required.")

    if settings.elevenlabs_api_key:
        voice_id = (
            settings.elevenlabs_voice_id_male
            if payload.voice_gender == "male"
            else settings.elevenlabs_voice_id_female
        )
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(
                url,
                headers={
                    "xi-api-key": settings.elevenlabs_api_key,
                    "Content-Type": "application/json",
                },
                json={"text": clean_text, "model_id": "eleven_turbo_v2_5"},
            )
        if resp.status_code < 400:
            return Response(content=resp.content, media_type="audio/mpeg")

    openai_key = settings.openai_api_key or (
        llm_headers.get("api_key") if (llm_headers.get("provider") or "") == "openai" else ""
    )
    if openai_key:
        voice = "onyx" if payload.voice_gender == "male" else "nova"
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(
                "https://api.openai.com/v1/audio/speech",
                headers={
                    "Authorization": f"Bearer {openai_key}",
                    "Content-Type": "application/json",
                },
                json={"model": "tts-1", "voice": voice, "input": clean_text},
            )
        if resp.status_code < 400:
            return Response(content=resp.content, media_type="audio/mpeg")

    raise HTTPException(
        status_code=503,
        detail="Neural cloud TTS is not configured (set ELEVENLABS_API_KEY or OPENAI_API_KEY); use browser Web Speech TTS.",
    )
