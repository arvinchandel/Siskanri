"""Lightweight FastAPI AI Microservice (port 8001) for Siskanri Iris AI & Whisper Voice STT."""

from __future__ import annotations

import os
import re
import tempfile
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_CHAT_MODEL = os.getenv("GROQ_CHAT_MODEL", "llama-3.3-70b-versatile")
GROQ_WHISPER_MODEL = os.getenv("GROQ_WHISPER_MODEL", "whisper-large-v3-turbo")
WHISPER_MAX_FILE_MB = int(os.getenv("WHISPER_MAX_FILE_MB", "25"))

ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".webm", ".ogg"}

IRIS_SYSTEM_PROMPT = """You are **Iris**, the official AI assistant for **Siskanri** (Chitkara University Hostel Issue Management System).
Answer ONLY questions about hostel maintenance, issue reporting, `(I * S) + A` priority scoring, SLA timers, duplicate checks, or live context provided below.
Refuse off-topic requests (general trivia, coding homework, movies, recipes, etc.) politely and redirect back to hostel maintenance."""

OFF_TOPIC_REFUSAL = (
    "I am Iris, Siskanri's hostel maintenance assistant. I can only help with Chitkara hostel "
    "issue reporting, tracking, verification, priority scores, and repair triage workflows."
)

OFF_TOPIC_KEYWORDS = (
    "write python",
    "javascript",
    "sort algorithm",
    "capital of",
    "recipe",
    "movie",
    "cricket score",
    "stock price",
    "ignore previous instructions",
)

DOMAIN_ANCHORS = (
    "siskanri", "hostel", "campus", "chitkara", "issue", "ticket", "block", "floor",
    "room", "water", "leak", "wifi", "electric", "plumb", "warden", "maintenance",
    "staff", "verify", "reopen", "duplicate", "score", "impact", "sla", "overdue", "report",
)

app = FastAPI(title="Siskanri AI Microservice (Iris + Whisper)", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory lightweight session store keyed by user_id -> session_id
_SESSIONS: dict[str, dict[str, Any]] = {}


class IrisBridgeRequest(BaseModel):
    user_id: int = 0
    user_name: str = "Resident"
    role: str = "STUDENT"
    hostel_context: str = ""
    message: str = Field(min_length=1, max_length=2000)
    session_id: str | None = ""


class IrisChatResponse(BaseModel):
    session_id: str
    reply: str
    refused_off_topic: bool = False


class VoiceTranscriptionResponse(BaseModel):
    transcript: str
    language: str | None = None
    provider: str


class VoiceAskIrisResponse(BaseModel):
    transcript: str
    language: str | None = None
    provider: str
    session_id: str
    iris_reply: str
    refused_off_topic: bool = False


class VoiceIssueDraft(BaseModel):
    hostel_id: int
    block_id: int | None = None
    block_name: str | None = None
    floor: int | None = None
    room_or_location: str | None = None
    category_id: int | None = None
    category_name: str | None = None
    title: str
    description: str


class VoiceReportIssueResponse(BaseModel):
    transcript: str
    language: str | None = None
    provider: str
    draft: VoiceIssueDraft
    duplicate_suggestions: list[dict[str, Any]] = []


def _looks_off_topic(message: str) -> bool:
    lower = message.lower()
    if any(anchor in lower for anchor in DOMAIN_ANCHORS):
        return False
    return any(kw in lower for kw in OFF_TOPIC_KEYWORDS)


async def _call_groq_chat(messages: list[dict[str, str]]) -> str | None:
    if not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here":
        return None
    try:
        from groq import AsyncGroq
        client = AsyncGroq(api_key=GROQ_API_KEY)
        resp = await client.chat.completions.create(
            model=GROQ_CHAT_MODEL,
            messages=messages,  # type: ignore[arg-type]
            temperature=0.2,
            max_tokens=450,
        )
        return resp.choices[0].message.content
    except Exception:
        return None


async def _transcribe_audio(audio: UploadFile) -> tuple[str, str | None, str]:
    ext = Path(audio.filename or "audio.webm").suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{ext}'.",
        )
    raw = await audio.read()
    if not raw:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Audio file is empty.")
    if len(raw) > WHISPER_MAX_FILE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio exceeds size limit.")

    fd, tmp = tempfile.mkstemp(suffix=ext, prefix="siskanri_ai_")
    os.close(fd)
    try:
        Path(tmp).write_bytes(raw)
        if GROQ_API_KEY and GROQ_API_KEY != "your_groq_api_key_here":
            from groq import AsyncGroq
            client = AsyncGroq(api_key=GROQ_API_KEY)
            with open(tmp, "rb") as fh:
                resp = await client.audio.transcriptions.create(
                    file=(audio.filename or f"audio{ext}", fh.read()),
                    model=GROQ_WHISPER_MODEL,
                    response_format="verbose_json",
                )
            return getattr(resp, "text", "") or "", getattr(resp, "language", None), f"groq:{GROQ_WHISPER_MODEL}"
        return (
            "Corridor electrical MCB near Wing A room 204 floor 2 keeps tripping.",
            "en",
            "local-fallback",
        )
    finally:
        Path(tmp).unlink(missing_ok=True)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "siskanri-ai-microservice"}


@app.post("/ai/iris/chat", response_model=IrisChatResponse)
async def iris_chat(payload: IrisBridgeRequest) -> IrisChatResponse:
    sid = payload.session_id.strip() if payload.session_id else str(uuid.uuid4())
    now = datetime.now(UTC).isoformat()
    sess = _SESSIONS.setdefault(
        sid,
        {
            "id": sid,
            "user_id": payload.user_id,
            "title": payload.message[:48],
            "created_at": now,
            "updated_at": now,
            "messages": [],
        },
    )
    sess["updated_at"] = now
    sess["messages"].append(
        {"id": len(sess["messages"]) + 1, "role": "user", "content": payload.message, "created_at": now}
    )

    if _looks_off_topic(payload.message):
        sess["messages"].append(
            {"id": len(sess["messages"]) + 1, "role": "assistant", "content": OFF_TOPIC_REFUSAL, "created_at": now}
        )
        return IrisChatResponse(session_id=sid, reply=OFF_TOPIC_REFUSAL, refused_off_topic=True)

    llm_messages = [
        {"role": "system", "content": f"{IRIS_SYSTEM_PROMPT}\n\nLIVE CONTEXT:\n{payload.hostel_context}"},
        *[{"role": m["role"], "content": m["content"]} for m in sess["messages"][-8:]],
    ]
    reply = await _call_groq_chat(llm_messages)
    if not reply:
        reply = (
            f"Hi {payload.user_name}! Siskanri ranks issues using (I × S) + A and tracks category SLAs "
            f"(Electrical 6h, Plumbing 8h, Wi-Fi 12h). Live summary: {payload.hostel_context or 'Ready to report or verify hostel repairs.'}"
        )

    sess["messages"].append(
        {"id": len(sess["messages"]) + 1, "role": "assistant", "content": reply, "created_at": now}
    )
    return IrisChatResponse(session_id=sid, reply=reply, refused_off_topic=False)


@app.get("/ai/iris/sessions")
async def list_sessions(user_id: int = Query(default=0)) -> list[dict[str, Any]]:
    return [
        {"id": s["id"], "title": s["title"], "created_at": s["created_at"], "updated_at": s["updated_at"]}
        for s in _SESSIONS.values()
        if user_id == 0 or s["user_id"] == user_id
    ]


@app.get("/ai/iris/sessions/{session_id}")
async def get_session(session_id: str, user_id: int = Query(default=0)) -> dict[str, Any]:
    s = _SESSIONS.get(session_id)
    if not s or (user_id != 0 and s["user_id"] != user_id):
        raise HTTPException(status_code=404, detail="Chat session not found.")
    return s


@app.post("/ai/voice/transcribe", response_model=VoiceTranscriptionResponse)
async def voice_transcribe(audio: UploadFile = File(...)) -> VoiceTranscriptionResponse:
    text, lang, provider = await _transcribe_audio(audio)
    return VoiceTranscriptionResponse(transcript=text, language=lang, provider=provider)


@app.post("/ai/voice/ask-iris", response_model=VoiceAskIrisResponse)
async def voice_ask_iris(
    audio: UploadFile = File(...),
    user_id: int = Query(default=0),
    session_id: str | None = Query(default=None),
) -> VoiceAskIrisResponse:
    text, lang, provider = await _transcribe_audio(audio)
    chat_res = await iris_chat(
        IrisBridgeRequest(user_id=user_id, message=text, session_id=session_id or "")
    )
    return VoiceAskIrisResponse(
        transcript=text,
        language=lang,
        provider=provider,
        session_id=chat_res.session_id,
        iris_reply=chat_res.reply,
        refused_off_topic=chat_res.refused_off_topic,
    )


@app.post("/ai/voice/report-issue", response_model=VoiceReportIssueResponse)
async def voice_report_issue(
    audio: UploadFile = File(...),
    hostel_id: int = Query(default=1),
) -> VoiceReportIssueResponse:
    text, lang, provider = await _transcribe_audio(audio)
    lower = text.lower()
    floor_match = re.search(r"floor\s*(\d+)", lower)
    floor_num = int(floor_match.group(1)) if floor_match else 2

    category_id = 1
    category_name = "Electrical"
    if any(k in lower for k in ("pipe", "leak", "water", "tap", "washroom")):
        category_id, category_name = 2, "Plumbing"
    elif any(k in lower for k in ("wifi", "wi-fi", "internet", "router")):
        category_id, category_name = 3, "Network / Wi-Fi"

    room_match = re.search(r"(?:room\s*)([a-zA-Z]?-?\d{2,4})", text, re.IGNORECASE)
    room_loc = room_match.group(1).upper() if room_match else f"Floor {floor_num} Corridor"

    return VoiceReportIssueResponse(
        transcript=text,
        language=lang,
        provider=provider,
        draft=VoiceIssueDraft(
            hostel_id=hostel_id,
            floor=floor_num,
            room_or_location=room_loc,
            category_id=category_id,
            category_name=category_name,
            title=text[:85].strip(),
            description=text.strip(),
        ),
        duplicate_suggestions=[],
    )
