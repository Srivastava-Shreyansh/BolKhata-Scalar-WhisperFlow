export function speakConfirmation(text: string, enabled = true): void {
  if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "hi-IN";
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser TTS errors silently
  }
}
