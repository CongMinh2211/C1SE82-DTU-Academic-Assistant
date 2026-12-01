"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { VoiceInput } from "@/components/voice-input";
import type { Message } from "@/lib/contracts";
import { shouldAutoPlay, speechText } from "@/lib/voice-playback";
import { initialVoiceState, readVoice, stopVoice, subscribeVoice, voiceState } from "@/lib/voice-controller";

type Props = {
  answer?: Message;
  language: string;
  enabled: boolean;
  onEnabledChange: (value: boolean) => void;
  requestId: string | null;
  onHandled: () => void;
  busy: boolean;
  draft: string;
  onDraftChange: (text: string) => void;
};

export function VoiceMode({ answer, language, enabled, onEnabledChange, requestId, onHandled, busy, draft, onDraftChange }: Props) {
  const { reading, notice } = useSyncExternalStore(subscribeVoice, voiceState, initialVoiceState);
  const [capturing, setCapturing] = useState(false);
  const text = answer && answer.status !== "error" && answer.status !== "processing" &&
    answer.citations.every(c => c.documentId !== "web") &&
    (answer.status !== "answered" || answer.citations.length > 0) ? speechText(answer.content) : "";

  const readAnswer = useCallback(() => readVoice(text, language), [text, language]);

  useEffect(() => {
    if (!shouldAutoPlay(enabled, busy, requestId, answer?.id, answer?.status)) return;
    const timer = window.setTimeout(() => {
      onHandled();
      if (!capturing) void readAnswer();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, busy, requestId, answer?.id, answer?.status, capturing, onHandled, readAnswer]);

  return <section className="voice-mode" aria-label="Chế độ giọng nói">
    <button type="button" className="voice-mode-toggle" disabled={busy} aria-expanded={enabled} onClick={() => {
      onHandled();
      onEnabledChange(!enabled);
    }}>
      <span aria-hidden="true">◉</span> Chế độ giọng nói <span aria-hidden="true">{enabled ? "−" : "+"}</span>
    </button>
    {enabled && <div className="voice-mode-content">
      <p>Nhấn <strong>Bắt đầu nói</strong>, kiểm tra câu hỏi bên dưới rồi nhấn <strong>Gửi</strong>. Trợ lý sẽ đọc câu trả lời từ tài liệu đã duyệt.</p>
      <VoiceInput showLabel value={draft} onChange={onDraftChange} disabled={busy} onCaptureChange={setCapturing} />
      <div className="voice-mode-actions">
        <button type="button" disabled={!text || busy || capturing || reading} onClick={readAnswer}>▶ Nghe câu trả lời gần nhất</button>
        <button type="button" disabled={!reading} onClick={stopVoice}>■ Dừng đọc</button>
      </div>
      <small role="status">{notice || (busy ? "Trợ lý đang tra tài liệu…" : !text ? "Khi có câu trả lời từ tài liệu, bạn có thể nghe lại tại đây." : "")}</small>
    </div>}
  </section>;
}
