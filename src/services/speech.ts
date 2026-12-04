import type { AccentOption, SpeechRateOption } from '../types/vocab';

function pickVoice(voices: SpeechSynthesisVoice[], accent: AccentOption): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const targetLower = accent.toLowerCase();
  const exactMatches = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === targetLower);

  const preferredKeywords =
    accent === 'en-GB'
      ? ['daniel', 'serena', 'google uk', 'martha', 'arthur', 'kate']
      : ['samantha', 'google us', 'alex', 'allison', 'ava', 'nicky'];

  for (const keyword of preferredKeywords) {
    const found = exactMatches.find((v) => v.name.toLowerCase().includes(keyword));
    if (found) return found;
  }

  if (exactMatches.length > 0) {
    const localExact = exactMatches.find((v) => v.localService);
    return localExact ?? exactMatches[0];
  }

  const englishFallback = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return englishFallback ?? null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakText(
  text: string,
  accent: AccentOption = 'en-US',
  rate: SpeechRateOption = 1.0
): boolean {
  const cleaned = text.trim();
  if (!cleaned || !isSpeechSupported()) return false;

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = accent;
  utterance.rate = rate;

  const voices = synth.getVoices();
  const voice = pickVoice(voices, accent);
  if (voice) {
    utterance.voice = voice;
  }

  synth.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
