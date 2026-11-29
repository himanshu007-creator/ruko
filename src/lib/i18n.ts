import type { Lang } from "./types";

export const LANGUAGE_NAMES: Record<Lang, { native: string; en: string }> = {
  "hi-IN": { native: "हिन्दी", en: "Hindi" },
  "en-IN": { native: "English", en: "English" },
  "bn-IN": { native: "বাংলা", en: "Bengali" },
  "gu-IN": { native: "ગુજરાતી", en: "Gujarati" },
  "kn-IN": { native: "ಕನ್ನಡ", en: "Kannada" },
  "ml-IN": { native: "മലയാളം", en: "Malayalam" },
  "mr-IN": { native: "मराठी", en: "Marathi" },
  "od-IN": { native: "ଓଡ଼ିଆ", en: "Odia" },
  "pa-IN": { native: "ਪੰਜਾਬੀ", en: "Punjabi" },
  "ta-IN": { native: "தமிழ்", en: "Tamil" },
  "te-IN": { native: "తెలుగు", en: "Telugu" },
};

/** Browser speech uses "or-IN" for Odia. */
export function browserLang(lang: Lang): string {
  return lang === "od-IN" ? "or-IN" : lang;
}

const UI = {
  ruko: { en: "RUKO", hi: "रुको" },
  rukoHint: { en: "Touch if the caller scares you", hi: "डर लगे तो दबाइए" },
  holdBadge: { en: "CALL ON HOLD · The caller cannot hear you", hi: "कॉल होल्ड पर · सामने वाला आपको नहीं सुन सकता" },
  holdMessagePlaying: { en: "The caller hears a short message.", hi: "सामने वाले को एक छोटा संदेश सुनाया जा रहा है।" },
  listening: { en: "Listening… speak freely", hi: "सुन रही हूँ… आराम से बोलिए" },
  thinking: { en: "Checking…", hi: "जाँच रही हूँ…" },
  speaking: { en: "Ruko is speaking", hi: "रुको बोल रही है" },
  typeHere: { en: "Or type what the caller said", hi: "या लिखिए कि फ़ोन करने वाले ने क्या कहा" },
  send: { en: "Send", hi: "भेजें" },
  yes: { en: "Yes", hi: "हाँ" },
  no: { en: "No", hi: "नहीं" },
  notSure: { en: "Not sure", hi: "पता नहीं" },
  repeat: { en: "Repeat", hi: "फिर से" },
  slower: { en: "Slower", hi: "धीरे" },
  disconnect: { en: "Disconnect", hi: "फ़ोन काटें" },
  returnToCall: { en: "Return to call", hi: "कॉल पर वापस" },
  callFamily: { en: "Call {family}", hi: "{family} को फ़ोन करें" },
  call1930: { en: "1930 Cyber help", hi: "1930 साइबर मदद" },
  alreadyPaid: { en: "I already paid", hi: "मैंने पैसे भेज दिए" },
  confirmReturn: { en: "This is a scam. Do you still want to return?", hi: "यह धोखा है। क्या आप फिर भी वापस जाना चाहते हैं?" },
  yesReturn: { en: "Yes, return", hi: "हाँ, वापस जाएँ" },
  sayThis: { en: "If you return, say only this:", hi: "वापस जाएँ तो बस इतना कहिए:" },
  block: { en: "Block this number", hi: "यह नंबर ब्लॉक करें" },
  blocked: { en: "Number blocked", hi: "नंबर ब्लॉक हो गया" },
  useButtons: { en: "Use buttons instead", hi: "बटन से जवाब दें" },
  language: { en: "Language", hi: "भाषा" },
  verdictHigh: { en: "SCAM", hi: "धोखा" },
  verdictMedium: { en: "CAN BE A SCAM", hi: "धोखा हो सकता है" },
  verdictLow: { en: "NO KNOWN SCAM PATTERN", hi: "कोई जाना-पहचाना धोखा नहीं" },
  goldenTitle: { en: "Golden Hour: act now", hi: "गोल्डन आवर: अभी कदम उठाइए" },
  goldenCall1930: { en: "Call 1930", hi: "1930 पर फ़ोन करें" },
  goldenCallBank: { en: "Call my bank", hi: "मेरे बैंक को फ़ोन करें" },
  goldenNoBank: { en: "Call the number on the back of your debit card", hi: "डेबिट कार्ड के पीछे लिखे नंबर पर फ़ोन कीजिए" },
  goldenSteps: {
    en: "1. Call 1930. 2. Call the bank and block the account. 3. Report on cybercrime.gov.in",
    hi: "1. 1930 पर फ़ोन कीजिए। 2. बैंक को फ़ोन करके खाता बंद करवाइए। 3. cybercrime.gov.in पर रिपोर्ट कीजिए",
  },
  checkACall: { en: "Check a call", hi: "कॉल की जाँच करें" },
  protected: { en: "Ruko protects your calls", hi: "रुको आपकी कॉल की रक्षा करता है" },
  incoming: { en: "Incoming call", hi: "कॉल आ रही है" },
  answer: { en: "Answer", hi: "उठाएँ" },
  decline: { en: "Decline", hi: "काटें" },
  unknownNumber: { en: "Not in your contacts", hi: "आपके संपर्कों में नहीं" },
  callEnded: { en: "Call ended", hi: "कॉल खत्म" },
  backHome: { en: "Done", hi: "ठीक है" },
  dialing: { en: "Calling", hi: "फ़ोन लग रहा है" },
  touchTitle: { en: "Answer with buttons", hi: "बटन से जवाब दीजिए" },
  videoSilent: { en: "Video call: Ruko is silent. Read the screen.", hi: "वीडियो कॉल: रुको चुप है। स्क्रीन पढ़िए।" },
  offline: { en: "Offline: Ruko is using the rules on this phone", hi: "इंटरनेट नहीं: रुको फ़ोन के नियम इस्तेमाल कर रहा है" },
  micOff: { en: "Microphone not available. Type, or touch the buttons.", hi: "माइक नहीं चल रहा। लिखिए, या बटन दबाइए।" },
  close: { en: "Close", hi: "बंद करें" },
  // v2
  hearing: { en: "I'm listening…", hi: "सुन रही हूँ…" },
  takeYourTime: { en: "Take your time… say more, or touch Done", hi: "आराम से बोलिए… और बताइए, या \"बस\" दबाइए" },
  speakNow: { en: "Speak now, in any language", hi: "अब बोलिए, किसी भी भाषा में" },
  done: { en: "Done", hi: "बस" },
  tapToSkip: { en: "Ruko is speaking · touch to skip", hi: "रुको बोल रही है · छोड़ने के लिए छुएँ" },
  type: { en: "Type", hi: "लिखें" },
  slideToAnswer: { en: "slide to answer", hi: "उठाने के लिए खिसकाएँ" },
  touchRukoNow: { en: "Feeling pressured? Touch RUKO", hi: "दबाव लग रहा है? रुको दबाइए" },
  onHoldPill: { en: "Caller on hold · can't hear you", hi: "कॉलर होल्ड पर · आपको नहीं सुन सकता" },
  greeting: { en: "Namaste, {name}", hi: "नमस्ते, {name}" },
  rukoOn: { en: "Ruko is on", hi: "रुको चालू है" },
  rukoOnSub: { en: "A RUKO button appears in every call", hi: "हर कॉल में रुको बटन दिखेगा" },
  demoScam: { en: "Get a scam call", hi: "धोखे वाली कॉल लें" },
  demoCourier: { en: "Get a courier call", hi: "कूरियर की कॉल लें" },
  demoLabel: { en: "Try it", hi: "आज़माइए" },
  settings: { en: "Settings", hi: "सेटिंग" },
  holdTitle: { en: "Putting the caller on hold", hi: "कॉलर को होल्ड पर डाल रहे हैं" },
  mute: { en: "Mute", hi: "म्यूट" },
  keypad: { en: "Keypad", hi: "कीपैड" },
  speaker: { en: "Speaker", hi: "स्पीकर" },
  addCall: { en: "Add", hi: "जोड़ें" },
  end: { en: "End", hi: "काटें" },
  family: { en: "family", hi: "परिवार" },
} as const;

export type UiKey = keyof typeof UI;

export function ui(key: UiKey, lang: Lang, vars: Record<string, string> = {}): string {
  const text: string = UI[key][lang === "hi-IN" ? "hi" : "en"];
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
