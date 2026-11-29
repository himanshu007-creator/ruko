import type { Lang } from "../types";

/**
 * Which language the elder actually spoke, so that Ruko answers, speaks and shows its screen
 * in that language. The profile language is only a starting guess: an elder set up by their
 * son in Hindi may answer in Punjabi, and Ruko must follow them, not the other way round.
 *
 * Order of evidence:
 *   1. The speech-to-text engine's own detection, when it reports one.
 *   2. The script. Eight of the eleven languages have a script of their own, so a single
 *      character settles it.
 *   3. Marker words, for the two ambiguous cases: Devanagari (Hindi vs Marathi) and Latin
 *      (English vs romanised Hindi).
 *
 * Pure and synchronous, so the browser runs the same function when the server is offline.
 */

/** A script that belongs to exactly one of our languages. One character is proof. */
const OWN_SCRIPT: [RegExp, Lang][] = [
  [/[਀-੿]/, "pa-IN"], // Gurmukhi
  [/[ঀ-৿]/, "bn-IN"], // Bengali
  [/[઀-૿]/, "gu-IN"], // Gujarati
  [/[଀-୿]/, "od-IN"], // Odia
  [/[஀-௿]/, "ta-IN"], // Tamil
  [/[ఀ-౿]/, "te-IN"], // Telugu
  [/[ಀ-೿]/, "kn-IN"], // Kannada
  [/[ഀ-ൿ]/, "ml-IN"], // Malayalam
];

const DEVANAGARI = /[ऀ-ॿ]/;

/** Marathi words that Hindi does not use. Both languages write in Devanagari. */
// No \b here: JavaScript word boundaries are ASCII-only and never match before a
// Devanagari letter. These words are distinctive enough as plain substrings.
const MARATHI = /(आहे|नाही|मला|तुम्ही|तुला|काय|झाल|करतो|करते|म्हणाल|पाहिजे|कशाला|त्याने|तिने|माझ्या|आम्ही|आणि)/;

/**
 * Romanised Hindi. An elder who types or speaks Hinglish is speaking Hindi, not English,
 * and must not be answered in English. Whole-word matches only: none of these is an
 * English word.
 */
const ROMAN_HINDI =
  /\b(bol|bola|bole|boli|kaha|kehta|kehte|keh|raha|rahe|rahi|hai|hain|tha|thi|paisa|paise|rupaye|rupay|nahi|nahin|mat|karo|kiya|diya|diye|bhej|bheja|bhejo|batana|bataya|mera|meri|mere|unhone|uska|uske|wala|wale|aur|phir|koi|kuch|abhi|kyunki|lekin|magar|accha|theek|haan|arre|sahab|maine|mujhe|humko|aapko|kisi|kisne|kitna|kitne|jaldi|turant|dhamki|pakda|thana|khata)\b/gi;

/** How sure we need to be before switching the whole interface to another language. */
const MIN_CHARS = 8;
const MIN_ROMAN_HITS = 2;

/** Map whatever the speech engine reports onto one of our eleven codes. */
export function normaliseSttLang(code: string | null | undefined, langs: readonly Lang[]): Lang | null {
  if (!code) return null;
  const c = code.trim().toLowerCase();
  if (c === "unknown" || c === "") return null;
  const exact = langs.find((l) => l.toLowerCase() === c);
  if (exact) return exact;
  // "hi", "hi-in", "or-IN" (Odia) and similar.
  const base = c.split(/[-_]/)[0];
  if (base === "or") return "od-IN";
  return langs.find((l) => l.split("-")[0] === base) ?? null;
}

/**
 * The language the elder spoke, or null when there is not enough evidence to change
 * anything. Never guesses: silence, a number or a single word leaves the language alone.
 */
export function detectLang(text: string, current: Lang, sttLang?: string | null, langs: readonly Lang[] = ALL): Lang | null {
  const sttGuess = normaliseSttLang(sttLang, langs);
  if (sttGuess) return sttGuess;

  const t = text.trim();
  if (t.replace(/[\s\d\p{P}]/gu, "").length < MIN_CHARS) return null;

  for (const [re, lang] of OWN_SCRIPT) if (re.test(t)) return lang;

  if (DEVANAGARI.test(t)) {
    // Hindi and Marathi share the script, so only a Marathi word moves us to Marathi.
    if (MARATHI.test(t)) return "mr-IN";
    return current === "mr-IN" ? "mr-IN" : "hi-IN";
  }

  // Latin script: Hinglish is Hindi, plain English is English.
  const hits = t.match(ROMAN_HINDI)?.length ?? 0;
  if (hits >= MIN_ROMAN_HITS) return "hi-IN";
  if (/[a-z]/i.test(t)) return "en-IN";
  return null;
}

const ALL = [
  "hi-IN", "en-IN", "bn-IN", "gu-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN",
] as const satisfies readonly Lang[];
