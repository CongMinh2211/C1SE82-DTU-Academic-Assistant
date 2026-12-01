import { matchingVoice, speechLanguage } from "./voice-playback";

type State = { reading: boolean; notice: string };
let state: State = { reading: false, notice: "" };
let attempt = 0;
let utterance: SpeechSynthesisUtterance | null = null;
const listeners = new Set<() => void>();
const initialState = state;
function update(next: State) { state = next; listeners.forEach((listener) => listener()); }
export function subscribeVoice(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function voiceState() { return state; }
export function initialVoiceState() { return initialState; }

export function stopVoice() {
  attempt++;
  if (utterance) {
    utterance.onstart = utterance.onend = utterance.onerror = null;
    utterance = null;
    window.speechSynthesis?.cancel();
  }
  update({ reading: false, notice: "" });
}

export async function readVoice(text: string, language: string) {
  if (!text || state.reading) return;
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    update({ reading: false, notice: "Trình duyệt này chưa hỗ trợ đọc thành tiếng." });
    return;
  }
  stopVoice();
  const currentAttempt = attempt;
  update({ reading: true, notice: "Đang chuẩn bị giọng đọc…" });
  const target = speechLanguage(text, language);
  if (!matchingVoice(synth.getVoices(), target)) {
    await new Promise<void>((resolve) => {
      const done = () => { window.clearTimeout(timer); synth.removeEventListener("voiceschanged", changed); resolve(); };
      const changed = () => { if (matchingVoice(synth.getVoices(), target)) done(); };
      const timer = window.setTimeout(done, 1500);
      synth.addEventListener("voiceschanged", changed);
    });
  }
  if (currentAttempt !== attempt) return;
  const voice = matchingVoice(synth.getVoices(), target);
  if (!voice) {
    update({ reading: false, notice: `Thiết bị chưa có giọng đọc ${target}. Hãy thêm giọng ngôn ngữ này trong cài đặt thiết bị hoặc thử trình duyệt khác.` });
    return;
  }
  const current = new SpeechSynthesisUtterance(text);
  current.lang = target;
  current.voice = voice;
  current.rate = 0.95;
  utterance = current;
  current.onstart = () => update({ reading: true, notice: "Đang đọc câu trả lời." });
  current.onend = () => { utterance = null; update({ reading: false, notice: "Đã đọc xong." }); };
  current.onerror = () => { utterance = null; update({ reading: false, notice: "Trình duyệt chưa phát được âm thanh. Vui lòng thử lại." }); };
  synth.speak(current);
}
