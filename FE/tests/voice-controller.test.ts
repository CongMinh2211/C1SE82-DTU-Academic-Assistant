import test from "node:test";
import assert from "node:assert/strict";
import { readVoice, stopVoice, subscribeVoice, voiceState } from "../lib/voice-controller";

test("rời trang không dừng đọc; nút dừng hủy phát và cập nhật trạng thái", async () => {
  let cancelled = 0;
  let spoken = 0;
  class MockUtterance { lang = ""; voice = null; onstart = null; onend = null; onerror = null; constructor(public text: string) {} }
  const synth = { getVoices: () => [{ lang: "vi-VN" }], cancel: () => { cancelled++; }, speak: () => { spoken++; } };
  Object.assign(globalThis, { window: { speechSynthesis: synth }, SpeechSynthesisUtterance: MockUtterance });
  const unsubscribe = subscribeVoice(() => {});
  await readVoice("Thông tin học vụ", "vi");
  assert.equal(spoken, 1);
  assert.equal(voiceState().reading, true);
  await readVoice("Một câu trả lời khác", "vi");
  assert.equal(spoken, 1);
  unsubscribe();
  assert.equal(cancelled, 0);
  assert.equal(voiceState().reading, true);
  stopVoice();
  assert.equal(cancelled, 1);
  assert.equal(voiceState().reading, false);
});
