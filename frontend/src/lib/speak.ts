/** Read text aloud with the browser's own voices (no internet or server needed on most devices). */
const VOICE_LANG: Record<string, string> = { en: "en-IN", te: "te-IN", hi: "hi-IN", ur: "ur-IN", kn: "kn-IN", ta: "ta-IN", mr: "mr-IN" };

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function speak(text: string, uiLang: string, onEnd?: () => void): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const want = VOICE_LANG[uiLang] ?? "en-IN";
  u.lang = want;
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang === want) ?? voices.find((v) => v.lang.startsWith(want.slice(0, 2)));
  if (voice) u.voice = voice;
  u.rate = 0.9;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}
