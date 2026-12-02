import { Bot, MessageSquare, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../../api/client";
import { siskanriApi } from "../../api/siskanriApi";
import type { IrisMessageOut } from "../../api/types";
import { VoiceMicButton } from "../common/VoiceMicButton";

const IRIS_SESSION_KEY = "siskanri_iris_session_id";

export function AskIrisWidget() {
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
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open || !sessionId) return;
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

  async function sendText(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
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
      const res = await siskanriApi.irisChat(trimmed, sessionId);
      if (res.session_id !== sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(IRIS_SESSION_KEY, res.session_id);
      }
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
    setErr("");
    setLoading(true);
    try {
      const res = await siskanriApi.voiceAskIris(blob, sessionId);
      if (res.session_id !== sessionId) {
        setSessionId(res.session_id);
        localStorage.setItem(IRIS_SESSION_KEY, res.session_id);
      }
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
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pixel-btn bg-pastel-yellow text-ink shadow-pixel-lg px-4 py-3 text-sm"
        >
          <MessageSquare className="w-5 h-5" />
          <span>{t("iris.fabLabel")}</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[400px] h-[520px] bg-cream-50 border-2 border-ink rounded-2xl shadow-pixel-lg flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-ink text-cream-50 px-4 py-3 flex items-center justify-between border-b-2 border-ink">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-pastel-yellow text-ink border-2 border-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display text-xs font-bold flex items-center gap-1">
                  {t("iris.title")} <Sparkles className="w-3 h-3 text-pastel-yellow" />
                </div>
                <div className="text-[10px] text-cream-200">{t("iris.subtitle")}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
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
                onClick={() => sendText(chip)}
                className="text-[11px] font-display bg-white border border-ink rounded-full px-2.5 py-0.5 shadow-pixel-sm hover:bg-pastel-yellow"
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
              disabled={loading}
              idleLabel="Voice Iris"
              recordingLabel="Stop"
              onAudioCaptured={handleVoiceAsk}
            />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("iris.placeholder")}
              className="pixel-input py-1.5 text-sm flex-1"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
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
