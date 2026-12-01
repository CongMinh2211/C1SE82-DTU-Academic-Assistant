// Làm gọn văn bản trước khi đọc; số trích dẫn và URL vẫn còn nguyên trên màn hình.
export function speechText(content: string): string {
  return content.replace(/\[\d+\]\(https?:\/\/[^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1")
    .replace(/https?:\/\/[^\s<>]+/g, " ")
    .replace(/\[\d+\]/g, " ").replace(/[*_#`]/g, " ")
    .replace(/\s*\n\s*(?:[-•]|\d+[.)])\s*/g, ". ")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/([.!?;:])\s*\.+/g, "$1")
    .replace(/\s+/g, " ").trim();
}

// Ưu tiên giọng phù hợp ngôn ngữ nội dung; thiếu giọng thì trình duyệt dùng mặc định.
export function speechLanguage(content: string, fallback: string): string {
  if (/[\u0900-\u097f]/.test(content)) return "hi-IN";
  if (/[àáạảãâăèéẹẻẽêìíịỉĩòóọỏõôơùúụủũưỳýỵỷỹđ]/i.test(content)) return "vi-VN";
  return fallback === "vi" ? "vi-VN" : fallback === "hi" ? "hi-IN" : "en-US";
}

export function matchingVoice<T extends { lang: string; name?: string }>(voices: T[], language: string): T | undefined {
  const code = language.toLowerCase().split(/[-_]/)[0];
  const sameLanguage = voices.filter((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === code);
  const exact = sameLanguage.filter((voice) => voice.lang.toLowerCase().replaceAll("_", "-") === language.toLowerCase());
  const candidates = exact.length ? exact : sameLanguage;
  return candidates.find((voice) => /natural|neural/i.test(voice.name ?? "")) ?? candidates[0];
}

// Chỉ phát lượt voice đã gửi; không tự đọc lại nội dung hội thoại cũ khi mở trang.
export function shouldAutoPlay(enabled: boolean, busy: boolean, requestId: string | null, answerId?: string, status?: string): boolean {
  return enabled && !busy && !!requestId && answerId === requestId && status !== "processing";
}
