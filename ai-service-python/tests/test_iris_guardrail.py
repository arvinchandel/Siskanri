"""Tests for Iris single-call JSON classification, 4-strike escalation, and 5-minute cooldown."""

from datetime import UTC, datetime, timedelta

import pytest
from httpx import ASGITransport, AsyncClient

from app import main as ai_main


@pytest.mark.asyncio
async def test_iris_single_call_json_and_4_strike_block(monkeypatch) -> None:
    ai_main._SESSIONS.clear()
    ai_main._GUARDRAIL_STATE.clear()
    calls = {"count": 0}

    async def fake_classify(messages, user_message, user_name, hostel_context):
        calls["count"] += 1
        if "pipe" in user_message.lower() or "hostel" in user_message.lower():
            return True, "Plumbing issues have an 8h SLA and rank by (I * S) + A."
        return False, "I can only help with Chitkara hostel maintenance and Siskanri."

    monkeypatch.setattr(ai_main, "_single_call_iris_classify", fake_classify)

    async with AsyncClient(
        transport=ASGITransport(app=ai_main.app), base_url="http://testserver"
    ) as client:
        # In-domain passes with 0 strikes
        ok = await client.post(
            "/ai/iris/chat",
            json={"user_id": 77, "message": "How fast are hostel pipe leaks fixed?", "session_id": "s1"},
        )
        assert ok.status_code == 200
        assert ok.json()["refused_off_topic"] is False
        assert ok.json()["strikes"] == 0
        assert ok.json()["blocked"] is False

        # Strikes 1, 2, 3 escalate warnings without blocking
        for expected_strike in (1, 2, 3):
            r = await client.post(
                "/ai/iris/chat",
                json={"user_id": 77, "message": "Tell me a movie joke", "session_id": "s1"},
            )
            assert r.status_code == 200
            body = r.json()
            assert body["refused_off_topic"] is True
            assert body["strikes"] == expected_strike
            assert body["blocked"] is False

        # Strike 4 triggers 5-minute (300s) block
        s4 = await client.post(
            "/ai/iris/chat",
            json={"user_id": 77, "message": "Write Python quicksort", "session_id": "new-session"},
        )
        assert s4.status_code == 200
        b4 = s4.json()
        assert b4["strikes"] == 4
        assert b4["blocked"] is True
        assert b4["retry_after_seconds"] == 300
        assert b4["blocked_until"] is not None

        # Subsequent call while blocked skips LLM entirely
        calls_before = calls["count"]
        blocked_call = await client.post(
            "/ai/iris/chat",
            json={"user_id": 77, "message": "Hostel water leak?", "session_id": "s1"},
        )
        assert blocked_call.status_code == 200
        assert blocked_call.json()["blocked"] is True
        assert blocked_call.json()["retry_after_seconds"] > 0
        assert calls["count"] == calls_before

        # Once cooldown expires, strikes reset and Iris responds again
        ai_main._GUARDRAIL_STATE["user:77"]["blocked_until"] = datetime.now(UTC) - timedelta(seconds=1)
        recovered = await client.post(
            "/ai/iris/chat",
            json={"user_id": 77, "message": "Hostel pipe leak status?", "session_id": "s1"},
        )
        assert recovered.status_code == 200
        assert recovered.json()["blocked"] is False
        assert recovered.json()["strikes"] == 0
        assert recovered.json()["refused_off_topic"] is False
