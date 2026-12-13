import { Bot, Clock, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../../api/client";
import { demoStore } from "../../api/demoStore";
import { siskanriApi } from "../../api/siskanriApi";
import type { IrisMessageOut } from "../../api/types";
import { VoiceMicButton } from "../common/VoiceMicButton";

const IRIS_SESSION_KEY = "siskanri_iris_session_id";
const IRIS_GUARDRAIL_KEY = "siskanri_iris_guardrail";

interface GuardrailLocalState {
  strikes: number;
  blockedUntil: number | null;
}

function loadGuardrailState(): GuardrailLocalState {
  try {
    const raw = localStorage.getItem(IRIS_GUARDRAIL_KEY);
    if (!raw) return { strikes: 0, blockedUntil: null };
    const parsed = JSON.parse(raw) as GuardrailLocalState;
    if (parsed.blockedUntil && Date.now() >= parsed.blockedUntil) {
      localStorage.removeItem(IRIS_GUARDRAIL_KEY);
      return { strikes: 0, blockedUntil: null };
    }
    return {
      strikes: Number(parsed.strikes || 0),
      blockedUntil: parsed.blockedUntil ?? null
    };
  } catch {
    return { strikes: 0, blockedUntil: null };
  }
}

function saveGuardrailState(state: GuardrailLocalState): void {
  localStorage.setItem(IRIS_GUARDRAIL_KEY, JSON.stringify(state));
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function AskIrisWidget({ isGuest = false }: { isGuest?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(() =>
    localStorage.getItem(IRIS_SESSION_KEY)
  );
  const [messages, setMessages] = useState<IrisMessageOut[]>([
    {
      id: 0,
      role: "assistant",
      content:
        "Hi! I'm Iris. Ask me about hostel issue status, how (I × S) + A priority scoring works, or speak with the mic!",
      created_at: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [guardrail, setGuardrail] = useState<GuardrailLocalState>(loadGuardrailState);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const init = loadGuardrailState();
    return init.blockedUntil ? Math.max(0, Math.ceil((init.blockedUntil - Date.now()) / 1000)) : 0;
  });

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isBlocked = secondsLeft > 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!guardrail.blockedUntil) {
      setSecondsLeft(0);
      return undefined;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((guardrail.blockedUntil! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        const cleared = { strikes: 0, blockedUntil: null };
        setGuardrail(cleared);
        localStorage.removeItem(IRIS_GUARDRAIL_KEY);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [guardrail.blockedUntil]);

  useEffect(() => {
    if (!open || !sessionId || isGuest) return;
    siskanriApi
      .irisSessionDetail(sessionId)
      .then((detail) => {
        if (detail.messages?.length) {
          setMessages(detail.messages);
        }
      })
      .catch(() => {
        // Stale or offline session ID
      });
  }, [open, sessionId]);

  function applyGuardrailMeta(meta: {
    strikes?: number;
    blocked?: boolean;
    blocked_until?: string | null;
    retry_after_seconds?: number;
  }) {
    if (meta.strikes === undefined && !meta.blocked) return;
    let nextUntil: number | null = null;
    if (meta.blocked) {
      if (meta.blocked_until) {
        nextUntil = new Date(meta.blocked_until).getTime();
      } else {
        nextUntil = Date.now() + (meta.retry_after_seconds || 300) * 1000;
      }
    }
    const nextState: GuardrailLocalState = {
      strikes: meta.strikes ?? guardrail.strikes,
      blockedUntil: nextUntil
    };
    setGuardrail(nextState);
    saveGuardrailState(nextState);
  }

  async function sendText(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading || isBlocked) return;
    setErr("");
    setInput("");
    const optimisticUser: IrisMessageOut = {
      id: Date.now(),
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString()
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setLoading(true);
    try {
      const res = isGuest
        ? demoStore.irisChat(trimmed, sessionId)
        : await siskanriApi.irisChat(trimmed, sessionId);
      if (res.session_id !== sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(IRIS_SESSION_KEY, res.session_id);
      }
      applyGuardrailMeta(res);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: res.reply,
          created_at: new Date().toISOString()
        }
      ]);
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleVoiceAsk(blob: Blob) {
    if (isBlocked) return;
    setErr("");
    setLoading(true);
    try {
      const res = isGuest
        ? demoStore.voiceAskIris(sessionId)
        : await siskanriApi.voiceAskIris(blob, sessionId);
      if (res.session_id !== sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(IRIS_SESSION_KEY, res.session_id);
      }
      applyGuardrailMeta(res);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "user",
          content: `🎙️ ${res.transcript}`,
          created_at: new Date().toISOString()
        },
        {
          id: Date.now() + 1,
          role: "assistant",
          content: res.iris_reply,
          created_at: new Date().toISOString()
        }
      ]);
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setLoading(false);
    }
  }

  function resetSession() {
    localStorage.removeItem(IRIS_SESSION_KEY);
    setSessionId(null);
    setMessages([
      {
        id: 0,
        role: "assistant",
        content: "Started a fresh Iris session. How can I help with hostel maintenance?",
        created_at: new Date().toISOString()
      }
    ]);
  }

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`tactile-btn inline-flex items-center gap-2 rounded-xl border-2 border-[#141416] ${
            isBlocked ? "bg-pastel-coral text-white" : "bg-[#FACC15] text-[#141416]"
          } px-4 py-2.5 font-sans font-semibold text-sm shadow-[4px_4px_0px_#141416]`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{isBlocked ? `Iris Paused (${formatCountdown(secondsLeft)})` : t("iris.fabLabel")}</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[400px] h-[540px] bg-cream-50 border-2 border-ink rounded-2xl shadow-pixel-lg flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-ink text-cream-50 px-4 py-3 flex items-center justify-between border-b-2 border-ink">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-pastel-yellow text-ink border-2 border-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display text-xs font-bold flex items-center gap-1.5">
                  {t("iris.title")} <Sparkles className="w-3 h-3 text-pastel-yellow" />
                </div>
                <div className="text-[10px] text-cream-200">{t("iris.subtitle")}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {guardrail.strikes > 0 && (
                <span
                  className={`text-[10px] font-display font-bold px-2 py-0.5 rounded border ${
                    isBlocked
                      ? "bg-pastel-coral text-white border-white"
                      : "bg-pastel-yellow text-ink border-white"
                  }`}
                >
                  {isBlocked ? "BLOCKED" : `STRIKES ${guardrail.strikes}/4`}
                </span>
              )}
              <button
                type="button"
                onClick={resetSession}
                className="text-[10px] font-mono bg-white/15 hover:bg-white/25 px-2 py-1 rounded border border-white/30"
              >
                NEW
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Iris"
                className="p-1 bg-white text-ink border border-ink rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 5-Minute Cooldown Lock Banner or Strike Warning */}
          {isBlocked ? (
            <div className="px-3.5 py-2.5 bg-pastel-coral text-white border-b-2 border-ink flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Paused after 4 off-topic messages.</span>
              </div>
              <span className="font-mono text-xs font-bold bg-ink text-pastel-yellow px-2 py-0.5 rounded border border-white">
                {formatCountdown(secondsLeft)}
              </span>
            </div>
          ) : guardrail.strikes > 0 ? (
            <div className="px-3.5 py-2 bg-pastel-yellow text-ink border-b-2 border-ink flex items-center gap-2 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Hostel topics only — {4 - guardrail.strikes} warning
                {4 - guardrail.strikes === 1 ? "" : "s"} left before a 5-min pause.
              </span>
            </div>
          ) : null}

          {/* Quick Chips */}
          <div className="px-3 py-2 bg-cream-200 border-b-2 border-ink flex flex-wrap gap-1.5">
            {[
              t("iris.chipScore"),
              t("iris.chipUrgent"),
              t("iris.chipVerify")
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isBlocked || loading}
                onClick={() => sendText(chip)}
                className="text-[11px] font-display bg-white border border-ink rounded-full px-2.5 py-0.5 shadow-pixel-sm hover:bg-pastel-yellow disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-pixel-grid">
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] border-2 border-ink rounded-xl px-3 py-2 text-sm shadow-pixel-sm whitespace-pre-wrap ${
                      isUser ? "bg-pastel-blue text-ink" : "bg-white text-ink"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-pastel-yellow border-2 border-ink rounded-xl px-3 py-1.5 text-xs font-display animate-pulse">
                  IRIS THINKING...
                </div>
              </div>
            )}
            {err && (
              <div className="bg-pastel-coral text-white border-2 border-ink rounded-lg p-2 text-xs">
                {err}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
            }}
            className="p-2.5 bg-cream-200 border-t-2 border-ink flex items-center gap-2"
          >
            <VoiceMicButton
              compact
              disabled={loading || isBlocked}
              idleLabel="Voice Iris"
              recordingLabel="Stop"
              onAudioCaptured={handleVoiceAsk}
            />
            <input
              type="text"
              value={input}
              disabled={isBlocked}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isBlocked
                  ? `Paused for ${formatCountdown(secondsLeft)}...`
                  : t("iris.placeholder")
              }
              className="pixel-input py-1.5 text-sm flex-1 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || isBlocked || !input.trim()}
              className="pixel-btn bg-ink text-cream-50 px-3 py-2"
              aria-label={t("iris.send")}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
