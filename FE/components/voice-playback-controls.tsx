"use client";
import { useSyncExternalStore } from "react";
import { initialVoiceState, stopVoice, subscribeVoice, voiceState } from "@/lib/voice-controller";

export function VoicePlaybackControls() {
  const { reading } = useSyncExternalStore(subscribeVoice, voiceState, initialVoiceState);
  if (!reading) return null;
  return <div className="voice-floating-control" role="status">
    <span>Đang đọc câu trả lời</span>
    <button type="button" onClick={stopVoice}>■ Dừng đọc</button>
  </div>;
}
