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
  ruko: { en: "RUKO", hi: "रुको", pa: "ਰੁਕੋ" },
  you: { en: "You", hi: "आप", pa: "ਤੁਸੀਂ" },
  rukoHint: { en: "Touch if the caller scares you", hi: "डर लगे तो दबाइए", pa: "ਜੇਕਰ ਕਾਲਰ ਡਰਾਉਂਦਾ ਹੋਵੇ ਤਾਂ ਛੂਹੋ" },
  holdBadge: { en: "CALL ON HOLD · The caller cannot hear you", hi: "कॉल होल्ड पर · सामने वाला आपको नहीं सुन सकता", pa: "ਕਾਲ ਹੋਲਡ ’ਤੇ · ਕਾਲਰ ਤੁਹਾਨੂੰ ਨਹੀਂ ਸੁਣ ਸਕਦਾ" },
  holdMessagePlaying: { en: "The caller hears a short message.", hi: "सामने वाले को एक छोटा संदेश सुनाया जा रहा है।", pa: "ਕਾਲਰ ਨੂੰ ਛੋਟਾ ਸੁਨੇਹਾ ਸੁਣਾਇਆ ਜਾ ਰਿਹਾ ਹੈ।" },
  listening: { en: "Listening… speak freely", hi: "सुन रही हूँ… आराम से बोलिए", pa: "ਸੁਣ ਰਹੀ ਹਾਂ… ਆਜ਼ਾਦੀ ਨਾਲ ਬੋਲੋ" },
  thinking: { en: "Checking…", hi: "जाँच रही हूँ…", pa: "ਜਾਂਚ ਰਹੀ ਹਾਂ…" },
  speaking: { en: "Ruko is speaking", hi: "रुको बोल रही है", pa: "Ruko ਬੋਲ ਰਹੀ ਹੈ" },
  typeHere: { en: "Or type what the caller said", hi: "या लिखिए कि फ़ोन करने वाले ने क्या कहा", pa: "ਜਾਂ ਲਿਖੋ ਕਿ ਕਾਲਰ ਨੇ ਕੀ ਕਿਹਾ" },
  send: { en: "Send", hi: "भेजें", pa: "ਭੇਜੋ" },
  yes: { en: "Yes", hi: "हाँ", pa: "ਹਾਂ" },
  no: { en: "No", hi: "नहीं", pa: "ਨਹੀਂ" },
  notSure: { en: "Not sure", hi: "पता नहीं", pa: "ਪਤਾ ਨਹੀਂ" },
  repeat: { en: "Repeat", hi: "फिर से", pa: "ਫਿਰ ਕਰੋ" },
  slower: { en: "Slower", hi: "धीरे", pa: "ਧੀਰੇ" },
  disconnect: { en: "Disconnect", hi: "फ़ोन काटें", pa: "ਫੋਨ ਕੱਟੋ" },
  returnToCall: { en: "Return to call", hi: "कॉल पर वापस", pa: "ਕਾਲ 'ਤੇ ਵਾਪਸ ਜਾਓ" },
  callFamily: { en: "Call {family}", hi: "{family} को फ़ोन करें", pa: "{family} ਨੂੰ ਫੋਨ ਕਰੋ" },
  call1930: { en: "1930 Cyber help", hi: "1930 साइबर मदद", pa: "1930 ਸਾਇਬਰ ਮਦਦ" },
  alreadyPaid: { en: "I already paid", hi: "मैंने पैसे भेज दिए", pa: "ਮੈਂ ਪਹਿਲਾਂ ਹੀ ਭੁਗਤਾਨ ਕੀਤਾ" },
  confirmReturn: { en: "This is a scam. Do you still want to return?", hi: "यह धोखा है। क्या आप फिर भी वापस जाना चाहते हैं?", pa: "ਇਹ ਧੋਖਾ ਹੈ। ਕੀ ਤੁਸੀਂ ਫਿਰ ਵੀ ਵਾਪਸ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ?" },
  yesReturn: { en: "Yes, return", hi: "हाँ, वापस जाएँ", pa: "ਹਾਂ, ਵਾਪਸ ਜਾਓ" },
  sayThis: { en: "If you return, say only this:", hi: "वापस जाएँ तो बस इतना कहिए:", pa: "ਜੇ ਤੁਸੀਂ ਵਾਪਸ ਜਾਂਦੇ ਹੋ, ਤਾਂ ਇਹ ਕਹੋ:" },
  block: { en: "Block this number", hi: "यह नंबर ब्लॉक करें", pa: "ਇਸ ਨੰਬਰ ਨੂੰ ਬਲੌਕ ਕਰੋ" },
  blocked: { en: "Number blocked", hi: "नंबर ब्लॉक हो गया", pa: "ਨੰਬਰ ਬਲੌਕ ਹੋ ਗਿਆ" },
  useButtons: { en: "Use buttons instead", hi: "बटन से जवाब दें", pa: "ਬਟਨ ਵਰਤੋ" },
  language: { en: "Language", hi: "भाषा", pa: "ਭਾਸ਼ਾ" },
  verdictHigh: { en: "SCAM", hi: "धोखा", pa: "ਠੱਗੀ" },
  verdictMedium: { en: "CAN BE A SCAM", hi: "धोखा हो सकता है", pa: "ਠੱਗੀ ਹੋ ਸਕਦੀ ਹੈ" },
  verdictLow: { en: "NO KNOWN SCAM PATTERN", hi: "कोई जाना-पहचाना धोखा नहीं", pa: "ਕੋਈ ਜਾਣੀ-ਪਛਾਣੀ ਠੱਗੀ ਨਹੀਂ" },
  goldenTitle: { en: "Golden Hour: act now", hi: "गोल्डन आवर: अभी कदम उठाइए", pa: "ਗੋਲਡਨ ਘੰਟਾ: ਹੁਣ ਕਰੋ" },
  goldenCall1930: { en: "Call 1930", hi: "1930 पर फ़ोन करें", pa: "1930 ਨੂੰ ਕਾਲ ਕਰੋ" },
  goldenCallBank: { en: "Call my bank", hi: "मेरे बैंक को फ़ोन करें", pa: "ਮੇਰੇ ਬੈਂਕ ਨੂੰ ਕਾਲ ਕਰੋ" },
  goldenNoBank: { en: "Call the number on the back of your debit card", hi: "डेबिट कार्ड के पीछे लिखे नंबर पर फ़ोन कीजिए", pa: "ਡੈਬਿਟ ਕਾਰਡ ਦੇ ਪਿੱਛੇ ਲਿਖੇ ਨੰਬਰ ਨੂੰ ਕਾਲ ਕਰੋ" },
  goldenSteps: {
    en: "1. Call 1930. 2. Call the bank and block the account. 3. Report on cybercrime.gov.in",
    hi: "1. 1930 पर फ़ोन कीजिए। 2. बैंक को फ़ोन करके खाता बंद करवाइए। 3. cybercrime.gov.in पर रिपोर्ट कीजिए",
    pa: "1. 1930 ਨੂੰ ਕਾਲ ਕਰੋ। 2. ਬੈਂਕ ਨੂੰ ਕਾਲ ਕਰਕੇ ਖਾਤਾ ਬਲੌਕ ਕਰੋ। 3. cybercrime.gov.in ’ਤੇ ਰਿਪੋਰਟ ਕਰੋ।",
  },
  checkACall: { en: "Check a call", hi: "कॉल की जाँच करें", pa: "ਕਾਲ ਦੀ ਜਾਂਚ ਕਰੋ" },
  protected: { en: "Ruko protects your calls", hi: "रुको आपकी कॉल की रक्षा करता है", pa: "ਰੁਕੋ ਤੁਹਾਡੀਆਂ ਕਾਲਾਂ ਦੀ ਰੱਖਿਆ ਕਰਦਾ ਹੈ" },
  incoming: { en: "Incoming call", hi: "कॉल आ रही है", pa: "ਆਉਂਦੀ ਕਾਲ" },
  answer: { en: "Answer", hi: "उठाएँ", pa: "ਜਵਾਬ ਦਿਓ" },
  decline: { en: "Decline", hi: "काटें", pa: "ਰੱਦ ਕਰੋ" },
  unknownNumber: { en: "Not in your contacts", hi: "आपके संपर्कों में नहीं", pa: "ਤੁਹਾਡੇ ਸੰਪਰਕਾਂ ਵਿੱਚ ਨਹੀਂ" },
  callEnded: { en: "Call ended", hi: "कॉल खत्म", pa: "ਕਾਲ ਖਤਮ" },
  backHome: { en: "Done", hi: "ठीक है", pa: "ਠੀਕ ਹੈ" },
  dialing: { en: "Calling", hi: "फ़ोन लग रहा है", pa: "ਕਾਲ ਕਰ ਰਹੇ" },
  touchTitle: { en: "Answer with buttons", hi: "बटन से जवाब दीजिए", pa: "ਬਟਨਾਂ ਨਾਲ ਜਵਾਬ ਦਿਓ" },
  videoSilent: { en: "Video call: Ruko is silent. Read the screen.", hi: "वीडियो कॉल: रुको चुप है। स्क्रीन पढ़िए।", pa: "ਵੀਡੀਓ ਕਾਲ: ਰੁਕੋ ਚੁੱਪ ਹੈ। ਸਕਰੀਨ ਪੜ੍ਹੋ।" },
  offline: { en: "Offline: Ruko is using the rules on this phone", hi: "इंटरनेट नहीं: रुको फ़ोन के नियम इस्तेमाल कर रहा है", pa: "ਆਫਲਾਈਨ: ਰੁਕੋ ਇਸ ਫੋਨ ਦੇ ਨਿਯਮ ਵਰਤ ਰਿਹਾ ਹੈ" },
  micOff: { en: "Microphone not available. Type, or touch the buttons.", hi: "माइक नहीं चल रहा। लिखिए, या बटन दबाइए।", pa: "ਮਾਈਕ ਉਪਲਬਧ ਨਹੀਂ। ਲਿਖੋ, ਜਾਂ ਬਟਨਾਂ ਨੂੰ ਦਬਾਓ।" },
  close: { en: "Close", hi: "बंद करें", pa: "ਬੰਦ ਕਰੋ" },
  // v2
  hearing: { en: "I'm listening…", hi: "सुन रही हूँ…", pa: "ਸੁਣ ਰਹੀ ਹਾਂ…" },
  takeYourTime: { en: "Take your time… say more, or touch Done", hi: "आराम से बोलिए… और बताइए, या \"बस\" दबाइए", pa: "ਆਪਣਾ ਸਮਾਂ ਲਓ… ਹੋਰ ਦੱਸੋ, ਜਾਂ \"ਬਸ\" ਦਬਾਓ" },
  speakNow: { en: "Speak now, in any language", hi: "अब बोलिए, किसी भी भाषा में", pa: "ਹੁਣ ਬੋਲੋ, ਕਿਸੇ ਵੀ ਭਾਸ਼ਾ ਵਿੱਚ" },
  done: { en: "Done", hi: "बस", pa: "ਬਸ" },
  tapToSkip: { en: "Ruko is speaking · touch to skip", hi: "रुको बोल रही है · छोड़ने के लिए छुएँ", pa: "ਰੁਕੋ ਬੋਲ ਰਹੀ ਹੈ · ਛੱਡਣ ਲਈ ਛੂਹੋ" },
  type: { en: "Type", hi: "लिखें", pa: "ਲਿਖੋ" },
  slideToAnswer: { en: "slide to answer", hi: "उठाने के लिए खिसकाएँ", pa: "ਜਵਾਬ ਲਈ ਖਿਸਕਾਓ" },
  touchRukoNow: { en: "Feeling pressured? Touch RUKO", hi: "दबाव लग रहा है? रुको दबाइए", pa: "ਦਬਾਅ ਮਹਿਸੂਸ ਹੋ ਰਿਹਾ ਹੈ? RUKO ਨੂੰ ਛੂਹੋ" },
  onHoldPill: { en: "Caller on hold · can't hear you", hi: "कॉलर होल्ड पर · आपको नहीं सुन सकता", pa: "ਕਾਲਰ ਹੋਲਡ ’ਤੇ ਹੈ · ਤੁਹਾਨੂੰ ਨਹੀਂ ਸੁਣ ਸਕਦਾ" },
  greeting: { en: "Namaste, {name}", hi: "नमस्ते, {name}", pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, {name}" },
  rukoOn: { en: "Ruko is on", hi: "रुको चालू है", pa: "ਰੁਕੋ ਚਾਲੂ ਹੈ" },
  rukoOnSub: { en: "A RUKO button appears in every call", hi: "हर कॉल में रुको बटन दिखेगा", pa: "ਹਰ ਕਾਲ ਵਿੱਚ RUKO ਬਟਨ ਦਿਖਾਈ ਦਿੰਦਾ ਹੈ" },
  demoScam: { en: "Get a scam call", hi: "धोखे वाली कॉल लें", pa: "ਧੋਖੇ ਦੀ ਕਾਲ ਲਵੋ" },
  demoCourier: { en: "Get a courier call", hi: "कूरियर की कॉल लें", pa: "ਕੂਰੀਅਰ ਕਾਲ ਲਵੋ" },
  demoLabel: { en: "Try it", hi: "आज़माइए", pa: "ਕੋਸ਼ਿਸ਼ ਕਰੋ" },
  settings: { en: "Settings", hi: "सेटिंग", pa: "ਸੈਟਿੰਗ" },
  holdTitle: { en: "Putting the caller on hold", hi: "कॉलर को होल्ड पर डाल रहे हैं", pa: "ਕਾਲਰ ਨੂੰ ਹੋਲਡ 'ਤੇ ਰੱਖੋ" },
  mute: { en: "Mute", hi: "म्यूट", pa: "ਮਿਊਟ ਕਰੋ" },
  keypad: { en: "Keypad", hi: "कीपैड", pa: "ਕੀਪੈਡ" },
  speaker: { en: "Speaker", hi: "स्पीकर", pa: "ਸਪੀਕਰ" },
  addCall: { en: "Add", hi: "जोड़ें", pa: "ਜੋੜੋ" },
  end: { en: "End", hi: "काटें", pa: "ਖਤਮ ਕਰੋ" },
  family: { en: "family", hi: "परिवार", pa: "ਪਰਿਵਾਰ" },
  // v3: closing the loop. After a verdict there is one action, not a menu.
  hangUpNow: { en: "Hang up now", hi: "अभी फ़ोन काटिए", pa: "ਹੁਣ ਫੋਨ ਕੱਟੋ" },
  moreChoices: { en: "Other choices", hi: "और विकल्प", pa: "ਹੋਰ ਚੋਣਾਂ" },
  whatHappened: { en: "What happened", hi: "क्या हुआ", pa: "ਕੀ ਹੋਇਆ?" },
  familyTold: { en: "{family} was told", hi: "{family} को बता दिया", pa: "{family} ਨੂੰ ਦੱਸਿਆ ਗਿਆ" },
  familyNotTold: { en: "Nobody was told yet", hi: "अभी किसी को नहीं बताया", pa: "ਅਜੇ ਤੱਕ ਕਿਸੇ ਨੂੰ ਨਹੀਂ ਦੱਸਿਆ" },
  outOfCall: { en: "You are out of that call.", hi: "आप उस कॉल से बाहर हैं।", pa: "ਤੁਸੀਂ ਉਸ ਕਾਲ ਤੋਂ ਬਾਹਰ ਹੋ" },
  doThisNext: { en: "Do this next", hi: "अब यह कीजिए", pa: "ਅਗਲਾ ਇਹ ਕਰੋ" },
  dontPayEver: { en: "Do not send money. Not now, not later.", hi: "पैसे मत भेजिए। अभी भी नहीं, बाद में भी नहीं।", pa: "ਪੈਸਾ ਨਾ ਭੇਜੋ। ਹੁਣ ਨਹੀਂ, ਬਾਅਦ ਵਿੱਚ ਵੀ ਨਹੀਂ।" },
  theyMayCallAgain: { en: "They may call again from a new number.", hi: "वे नए नंबर से फिर फ़ोन कर सकते हैं।", pa: "ਉਹ ਨਵੇਂ ਨੰਬਰ ਤੋਂ ਫਿਰ ਕਾਲ ਕਰ ਸਕਦੇ ਹਨ।" },
} as const;

export type UiKey = keyof typeof UI;

export function ui(key: UiKey, lang: Lang, vars: Record<string, string> = {}): string {
  // Hindi, English and Punjabi are hand-written. Every other language falls back to English,
  // the same way src/lib/dialog/templates.ts treats its Tier 2 languages: the reply and the
  // voice are still translated at runtime, but the chrome stays English until it is written.
  const entry = UI[key];
  const text: string = lang === "hi-IN" ? entry.hi : lang === "pa-IN" ? entry.pa : entry.en;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}
