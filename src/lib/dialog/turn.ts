// Patient turn-taking for older speakers.
// Elders pause mid-sentence ("woh bola ki... aur phir..."). Ending the turn after a short
// silence cuts them off and Ruko answers a half story. These rules decide how long Ruko
// waits after the voice stops. Pure function: shared by every listener, unit tested.

export const TURN_LIMITS = {
  /** Silence before Ruko answers a normal, finished-sounding sentence. */
  baseMs: 2000,
  /** The last word is a connector or filler: the elder is clearly not finished. */
  trailingMs: 3500,
  /** Very short so far (under 3 words): probably still thinking. */
  shortMs: 3000,
  /** A sound shorter than this is a cough, click or "hmm", not speech. */
  minSpeechMs: 250,
  /** One turn never runs longer than this. */
  maxTurnMs: 45_000,
} as const;

// Words that mean "there is more coming", in Hindi (Roman + Devanagari), English and Hinglish fillers.
const CONNECTORS = new Set([
  "aur", "or", "phir", "fir", "to", "toh", "ki", "ke", "ka", "lekin", "par", "magar", "matlab", "woh", "wo",
  "jo", "jab", "kyunki", "kyuki", "isliye", "ne", "se", "ko",
  "और", "फिर", "तो", "कि", "के", "का", "लेकिन", "पर", "मतलब", "वो", "वह", "जो", "जब", "क्योंकि", "इसलिए", "ने", "से", "में", "को",
  "and", "but", "so", "because", "then", "that", "the", "a", "to", "um", "uh", "umm", "hmm", "er", "like", "said",
]);

export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?;:"'“”‘’()।…-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** True when the sentence ends on a word that cannot end a thought ("...aur", "...and"). */
export function endsOpen(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  // "..." or a trailing comma also mean "not finished".
  if (/(\.\.\.|…|,)$/.test(trimmed)) return true;
  const words = wordsOf(trimmed);
  return words.length > 0 && CONNECTORS.has(words[words.length - 1]);
}

/**
 * How long to wait in silence before the turn ends.
 * `text` is everything heard in this turn so far (may be empty when we only have audio).
 * `speechMs` is how long the elder has spoken in this turn.
 */
export function endOfTurnDelayMs({ text, speechMs }: { text: string; speechMs: number }): number {
  if (endsOpen(text)) return TURN_LIMITS.trailingMs;
  const n = wordsOf(text).length;
  // Audio-only listeners have no words: a short burst means "still thinking".
  if ((text && n < 3) || (!text && speechMs < 1500)) return TURN_LIMITS.shortMs;
  return TURN_LIMITS.baseMs;
}

/** Should the turn be force-closed (it has gone on for too long)? */
export function turnTooLong(startedAt: number, now: number): boolean {
  return now - startedAt >= TURN_LIMITS.maxTurnMs;
}
