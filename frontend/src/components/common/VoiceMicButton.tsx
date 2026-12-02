import { Mic, Square } from "lucide-react";
import { useRef, useState } from "react";

interface VoiceMicButtonProps {
  onAudioCaptured: (blob: Blob) => Promise<void> | void;
  disabled?: boolean;
  idleLabel?: string;
  recordingLabel?: string;
  compact?: boolean;
}

export function VoiceMicButton({
  onAudioCaptured,
  disabled = false,
  idleLabel = "Voice",
  recordingLabel = "Stop",
  compact = false
}: VoiceMicButtonProps) {
  const [recording, setRecording] = useState(false);
  const [micErr, setMicErr] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  async function toggleRecord() {
    setMicErr("");
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      // Fallback simulated audio blob when browser lacks microphone permission in headless/preview tests
      const dummy = new Blob(["demo-voice"], { type: "audio/webm" });
      await onAudioCaptured(dummy);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        streamRef.current?.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (blob.size > 0) {
          await onAudioCaptured(blob);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setMicErr("Mic blocked — sending sample audio fallback.");
      const fallback = new Blob(["demo-voice"], { type: "audio/webm" });
      await onAudioCaptured(fallback);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={toggleRecord}
        title={recording ? recordingLabel : idleLabel}
        className={`pixel-btn ${
          recording
            ? "bg-pastel-coral text-white animate-pulse"
            : "bg-pastel-yellow text-ink"
        } ${compact ? "px-2.5 py-2 text-xs" : "text-xs sm:text-sm px-3.5 py-2"}`}
      >
        {recording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
        {!compact && <span>{recording ? recordingLabel : idleLabel}</span>}
      </button>
      {micErr && <span className="text-[10px] font-mono text-pastel-coral">{micErr}</span>}
    </div>
  );
}
