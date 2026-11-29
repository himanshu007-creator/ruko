// Fixed reply templates. Tier 1 languages (Hindi, English) are hand-written.
// Tier 2 languages fall back to English here; the server translates and caches them when
// an LLM key is set (see src/server/llm.ts). Ruko never says "safe" and never says "fraud"
// to the caller.

import type { Lang } from "../types";

export type TemplateId =
  | "HOLD_MESSAGE" | "GREET_HOLD" | "GREET_AFTER" | "GREET_VIDEO"
  | "Q_MONEY" | "Q_SECRECY" | "Q_CREDENTIAL_APP"
  | "VERDICT_HIGH" | "VERDICT_HIGH_AFTER" | "VERDICT_MEDIUM" | "VERDICT_LOW" | "VERDICT_DELIVERY_OTP"
  | "ALERT_OFFER" | "ALERT_SENDING" | "ALERT_SENT" | "ALERT_FAILED" | "ALERT_DECLINED"
  | "DISCONNECTING" | "RETURNING" | "RETURN_BLOCKED" | "RETURN_SENTENCE" | "CALL_FAMILY" | "CALL_1930"
  | "GOLDEN_HOUR" | "DISCONNECTED_BY_CALLER" | "NOT_HEARD" | "NOISE" | "SILENCE_HELP" | "STOPPED"
  | "TOUCH_INTRO" | "T_AUTHORITY" | "T_MONEY" | "T_SECRECY" | "T_CREDENTIAL" | "T_PAID";

type Text = { en: string; hi: string };

export const TEMPLATES: Record<TemplateId, Text> = {
  HOLD_MESSAGE: {
    hi: "कृपया लाइन पर बने रहिए। जानकारी की जाँच हो रही है।",
    en: "Please stay on the line. We are checking the information.",
  },
  GREET_HOLD: {
    en: "I am Ruko. The call is on hold. The caller cannot hear you. Tell me what they said.",
    hi: "मैं रुको हूँ। कॉल होल्ड पर है, सामने वाला आपको नहीं सुन सकता। बताइए, उन्होंने क्या कहा?",
  },
  GREET_AFTER: {
    en: "I am Ruko. Tell me what the caller said.",
    hi: "मैं रुको हूँ। बताइए, फ़ोन करने वाले ने क्या कहा?",
  },
  GREET_VIDEO: {
    en: "Video call. I will not speak. Read the screen. Touch the answers.",
    hi: "वीडियो कॉल है। मैं नहीं बोलूँगी। स्क्रीन पढ़िए और जवाब दबाइए।",
  },
  Q_MONEY: { en: "Did they ask you to send money?", hi: "क्या उन्होंने पैसे भेजने को कहा?" },
  Q_SECRECY: {
    en: "Did they tell you to tell nobody, or not to disconnect?",
    hi: "क्या उन्होंने कहा कि किसी को मत बताना, या फ़ोन मत काटना?",
  },
  Q_CREDENTIAL_APP: {
    en: "Did they ask for an OTP, a PIN, or an app download?",
    hi: "क्या उन्होंने OTP, PIN, या कोई ऐप डाउनलोड करने को कहा?",
  },
  VERDICT_HIGH: {
    en: "This is a scam. {fact} Touch the red button to disconnect. Do not pay.",
    hi: "यह धोखा है। This is a scam. {fact} लाल बटन दबाकर फ़ोन काटिए। पैसे मत भेजिए।",
  },
  VERDICT_HIGH_AFTER: {
    en: "This was a scam. {fact} Do not pay. Do not call them back.",
    hi: "यह धोखा था। {fact} पैसे मत भेजिए। उन्हें वापस फ़ोन मत कीजिए।",
  },
  VERDICT_MEDIUM: {
    en: "This can be a scam. {fact} Do not pay. Talk to your family first.",
    hi: "यह धोखा हो सकता है। {fact} पैसे मत भेजिए। पहले परिवार से बात कीजिए।",
  },
  VERDICT_DELIVERY_OTP: {
    en: "Be careful. Give a delivery OTP only at your door. Never give a bank OTP.",
    hi: "सावधान रहिए। डिलीवरी OTP सिर्फ़ दरवाज़े पर दीजिए। बैंक का OTP कभी मत दीजिए।",
  },
  VERDICT_LOW: {
    en: "I found no known scam pattern. Still, do not pay before you talk to your family.",
    hi: "मुझे कोई जाना-पहचाना धोखा नहीं दिखा। फिर भी, परिवार से बात किए बिना पैसे मत भेजिए।",
  },
  ALERT_OFFER: { en: "Shall I send a message to {family}? Say yes or no.", hi: "क्या मैं {family} को खबर भेजूँ? हाँ या ना बोलिए।" },
  ALERT_SENDING: { en: "I am sending a message to {family} now.", hi: "मैं अभी {family} को खबर भेज रही हूँ।" },
  ALERT_SENT: { en: "I sent a message to {family}.", hi: "मैंने {family} को खबर भेज दी है।" },
  ALERT_FAILED: {
    en: "I could not send the message. Touch \"Call {family}\".",
    hi: "मैं खबर नहीं भेज पाई। \"{family} को फ़ोन करें\" दबाइए।",
  },
  ALERT_DECLINED: { en: "Okay. I will not send a message.", hi: "ठीक है। मैं खबर नहीं भेजूँगी।" },
  DISCONNECTING: { en: "I am disconnecting the call.", hi: "मैं फ़ोन काट रही हूँ।" },
  RETURNING: {
    en: "I am returning you to the call. The caller can hear you now.",
    hi: "मैं आपको वापस कॉल पर ले जा रही हूँ। अब सामने वाला आपको सुन सकता है।",
  },
  RETURN_BLOCKED: {
    en: "This is a scam. To return, touch \"Return to call\" on the screen.",
    hi: "यह धोखा है। वापस जाने के लिए स्क्रीन पर \"कॉल पर वापस\" दबाइए।",
  },
  RETURN_SENTENCE: { en: "I will call the police station myself.", hi: "मुझे पुलिस स्टेशन से खुद बात करनी है।" },
  CALL_FAMILY: { en: "I am disconnecting this call and calling {family}.", hi: "मैं यह फ़ोन काटकर {family} को फ़ोन लगा रही हूँ।" },
  CALL_1930: { en: "I am disconnecting this call and calling 1930.", hi: "मैं यह फ़ोन काटकर 1930 पर फ़ोन लगा रही हूँ।" },
  GOLDEN_HOUR: {
    en: "Call 1930 now. Then call your bank. The buttons are on the screen.",
    hi: "अभी 1930 पर फ़ोन कीजिए। फिर अपने बैंक को फ़ोन कीजिए। बटन स्क्रीन पर हैं।",
  },
  DISCONNECTED_BY_CALLER: { en: "The caller disconnected. Tell me the rest.", hi: "सामने वाले ने फ़ोन काट दिया। बाकी बात मुझे बताइए।" },
  NOT_HEARD: { en: "I did not hear you. Please say it again.", hi: "मैंने सुना नहीं। कृपया फिर से बोलिए।" },
  NOISE: { en: "There is noise. Come close, or touch the buttons.", hi: "आवाज़ में शोर है। पास आकर बोलिए, या बटन दबाइए।" },
  SILENCE_HELP: { en: "Take your time. You can also touch the buttons.", hi: "आराम से बोलिए। आप बटन भी दबा सकते हैं।" },
  STOPPED: { en: "Okay. I am here if you need me.", hi: "ठीक है। ज़रूरत हो तो मैं यहीं हूँ।" },
  TOUCH_INTRO: { en: "Touch Yes, No, or Not sure.", hi: "हाँ, ना, या पता नहीं दबाइए।" },
  T_AUTHORITY: {
    en: "Did the caller say they are police, CBI, a court, TRAI or the bank?",
    hi: "क्या फ़ोन करने वाले ने खुद को पुलिस, CBI, कोर्ट, TRAI या बैंक बताया?",
  },
  T_MONEY: { en: "Did they ask for money or a transfer?", hi: "क्या उन्होंने पैसे या ट्रांसफ़र माँगा?" },
  T_SECRECY: {
    en: "Did they tell you to tell nobody, or to stay on the call?",
    hi: "क्या उन्होंने कहा किसी को मत बताना, या फ़ोन पर बने रहना?",
  },
  T_CREDENTIAL: { en: "Did they ask for an OTP, a PIN or an app?", hi: "क्या उन्होंने OTP, PIN या कोई ऐप माँगा?" },
  T_PAID: { en: "Did you send money already?", hi: "क्या आपने पैसे भेज दिए हैं?" },
};

/** Tier 1 languages have hand-written text. */
export function tier(lang: Lang): 1 | 2 {
  return lang === "hi-IN" || lang === "en-IN" ? 1 : 2;
}

export function baseLang(lang: Lang): "hi" | "en" {
  return lang === "hi-IN" ? "hi" : "en";
}

export function t(id: TemplateId, lang: Lang, vars: Record<string, string> = {}): string {
  const text = TEMPLATES[id][baseLang(lang)];
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "").replace(/\s+/g, " ").trim();
}

/** Bilingual hold message: Hindi, pause, English. Never says "fraud". */
export function holdMessage(): { hi: string; en: string } {
  return { hi: TEMPLATES.HOLD_MESSAGE.hi, en: TEMPLATES.HOLD_MESSAGE.en };
}
