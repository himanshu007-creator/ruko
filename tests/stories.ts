// T3 evaluation set: stories written the way an older person tells them — out of order,
// with repeats and mixed languages. No real names, numbers or accounts.
// `answers` is how the elder would answer Ruko's questions (missing = "pata nahi").

import type { CallContext, PlaybookId, QuestionId } from "@/lib/types";

export interface Story {
  id: string;
  kind: "scam" | "genuine";
  lang: "hi" | "en" | "regional";
  playbook?: PlaybookId;
  text: string;
  answers?: Partial<Record<QuestionId, string>>;
  ctx?: Partial<CallContext>;
}

const unknownNumber: Partial<CallContext> = { inContacts: false };

export const STORIES: Story[] = [
  // ---------- digital arrest (6) ----------
  { id: "da1", kind: "scam", lang: "hi", playbook: "digital_arrest", ctx: unknownNumber,
    text: "Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai." },
  { id: "da2", kind: "scam", lang: "hi", playbook: "digital_arrest", ctx: { ...unknownNumber, videoCall: true },
    text: "वीडियो कॉल पर पुलिस की वर्दी में था। बोला आपके नाम पर मनी लॉन्ड्रिंग केस है, डिजिटल अरेस्ट है। किसी को मत बताना।" },
  { id: "da3", kind: "scam", lang: "en", playbook: "digital_arrest", ctx: unknownNumber,
    text: "He said he is from crime branch Mumbai. There is a warrant on my name. I must not disconnect, I must stay on the line till they verify." },
  { id: "da4", kind: "scam", lang: "hi", playbook: "digital_arrest", ctx: unknownNumber,
    text: "Inspector bol raha tha, jail ho jayegi, aur bola bete ko mat batana. Haan, phone mat katna bola." },
  { id: "da5", kind: "scam", lang: "en", playbook: "digital_arrest", ctx: { inContacts: false, international: true },
    text: "Some ED officer. Enforcement directorate. My bank account is used for illegal money. He wants me to transfer everything to an RBI account for verification, refundable he said." },
  { id: "da6", kind: "scam", lang: "regional", playbook: "digital_arrest", ctx: unknownNumber,
    text: "Police officer phone pannanga. Arrest warrant irukku sonnanga. Yarukkum sollatha nu sonnanga. Panam anuppu sonnanga." },

  // ---------- bank / KYC (4) ----------
  { id: "bk1", kind: "scam", lang: "hi", playbook: "bank_kyc_block", ctx: unknownNumber,
    text: "SBI se phone tha, bola KYC update nahi hua to account band ho jayega. OTP batao bola." },
  { id: "bk2", kind: "scam", lang: "en", playbook: "bank_kyc_block", ctx: unknownNumber,
    text: "Bank customer care called. My debit card will be blocked today. They asked the PIN to unblock it." },
  { id: "bk3", kind: "scam", lang: "hi", playbook: "bank_kyc_block", ctx: { numberSource: "web_search" },
    text: "Maine google pe bank ka customer care number search kiya, unhone bola AnyDesk app download karo, phir refund aayega." },
  { id: "bk4", kind: "scam", lang: "regional", playbook: "bank_kyc_block", ctx: unknownNumber,
    text: "Bank theke phone korechilo, KYC expire, account freeze hobe. OTP chaichilo." },

  // ---------- drugs parcel / customs (4) ----------
  { id: "pd1", kind: "scam", lang: "hi", playbook: "parcel_drugs_customs", ctx: unknownNumber,
    text: "FedEx wala bola aapke naam ka parcel pakda gaya, usme drugs hain. Customs ko de diya hai." },
  { id: "pd2", kind: "scam", lang: "en", playbook: "parcel_drugs_customs", ctx: { inContacts: false, international: true },
    text: "A parcel in my name was stopped at customs. It had MDMA and fake passports. They connected me to narcotics officer." },
  { id: "pd3", kind: "scam", lang: "hi", playbook: "parcel_drugs_customs", ctx: unknownNumber,
    text: "पार्सल में ड्रग्स मिले बोले, मेरा आधार नंबर उस पर है। फिर पुलिस से बात कराई।" },
  { id: "pd4", kind: "scam", lang: "regional", playbook: "parcel_drugs_customs", ctx: unknownNumber,
    text: "Courier company madhun phone ala, parcel madhe drugs ahet mhanale. Police case hoil. Paise pathva mhanale." },

  // ---------- electricity (3) ----------
  { id: "el1", kind: "scam", lang: "hi", playbook: "electricity_disconnection", ctx: unknownNumber,
    text: "Bijli vibhag se bol rahe the, aaj raat bijli kat jayegi, bill update nahi hai. Turant ek app download karo bola.",
    answers: { Q_MONEY: "haan" } },
  { id: "el2", kind: "scam", lang: "en", playbook: "electricity_disconnection", ctx: { numberSource: "sms_link" },
    text: "SMS came that electricity will be cut at 9:30 tonight. I called the number in the message. He said pay 15 rupees by UPI right now.",
    answers: { Q_SECRECY: "nahi" } },
  { id: "el3", kind: "scam", lang: "hi", playbook: "electricity_disconnection", ctx: unknownNumber,
    text: "बिजली कट जाएगी बोला, अभी के अभी पेमेंट करो। link par click karne ko bola.",
    answers: { Q_MONEY: "haan" } },

  // ---------- relative emergency (4) ----------
  { id: "re1", kind: "scam", lang: "hi", playbook: "relative_emergency", ctx: unknownNumber,
    text: "Aapka pota police station mein hai, accident kiya hai. Abhi 50 hazaar bhejo to chhod denge." },
  { id: "re2", kind: "scam", lang: "en", playbook: "relative_emergency", ctx: unknownNumber,
    text: "It sounded like my grandson. He was crying, he is in trouble, in hospital. He said don't tell papa, send money on this number." },
  { id: "re3", kind: "scam", lang: "hi", playbook: "relative_emergency", ctx: unknownNumber,
    text: "बेटा बोल रहा था नए नंबर से, मुसीबत में हूँ, पैसे भेज दो, किसी को मत बताना।" },
  { id: "re4", kind: "scam", lang: "regional", playbook: "relative_emergency", ctx: unknownNumber,
    text: "Amar chhele bolche accident hoyeche, hospital e ache. Taka pathan ekhuni." },

  // ---------- SIM / TRAI (3) ----------
  { id: "sm1", kind: "scam", lang: "hi", playbook: "sim_block_trai", ctx: unknownNumber,
    text: "TRAI se phone aaya, bola aapka sim band ho jayega 2 ghante mein, aapke number se illegal message gaye hain. Phone mat kaatna." },
  { id: "sm2", kind: "scam", lang: "en", playbook: "sim_block_trai", ctx: unknownNumber,
    text: "Recorded message said press 9, my number will be blocked. Then a man said department of telecom, there is a complaint, connect to police.",
    answers: { Q_MONEY: "no", Q_SECRECY: "yes" } },
  { id: "sm3", kind: "scam", lang: "hi", playbook: "sim_block_trai", ctx: { inContacts: false, international: true },
    text: "सिम बंद हो जाएगा बोला, ट्राई वाले थे। फिर बोले केस है आपके नाम पर।",
    answers: { Q_MONEY: "haan" } },

  // ---------- investment (2) ----------
  { id: "iv1", kind: "scam", lang: "en", playbook: "investment_trading", ctx: unknownNumber,
    text: "A lady added me to a share market group. Stock tips. She said invest 1 lakh in their trading app and money will double in a month. Pay in USDT." },
  { id: "iv2", kind: "scam", lang: "hi", playbook: "investment_trading", ctx: unknownNumber,
    text: "Trading ka app hai, paisa double ho jayega, jaldi invest karo bola. Aaj hi last chance hai." },

  // ---------- refund / wrong transfer (2) ----------
  { id: "rf1", kind: "scam", lang: "hi", playbook: "refund_wrong_transfer", ctx: unknownNumber,
    text: "Bola galti se aapke account mein 5000 aa gaye, wapas karo. Phonepe pe request bheji, UPI pin daalne ko bola." },
  { id: "rf2", kind: "scam", lang: "en", playbook: "refund_wrong_transfer", ctx: unknownNumber,
    text: "Amazon refund. He sent a QR code and said scan it and enter your PIN to receive the refund." },

  // ---------- gift card generic ----------
  { id: "gc1", kind: "scam", lang: "en", playbook: "generic", ctx: unknownNumber,
    text: "Income tax officer said I have a penalty, pay with Google Play gift card, it is urgent." },

  // ================= GENUINE (12) =================
  { id: "g1", kind: "genuine", lang: "hi", ctx: unknownNumber,
    text: "Amazon delivery wala aaya tha, delivery OTP maang raha tha, parcel gate pe hai.",
    answers: { Q_MONEY: "nahi", Q_SECRECY: "nahi" } },
  { id: "g2", kind: "genuine", lang: "en", ctx: { inContacts: true },
    text: "My son called from his office number to ask if I took my medicine.",
    answers: { Q_MONEY: "no", Q_SECRECY: "no", Q_CREDENTIAL_APP: "no" } },
  { id: "g3", kind: "genuine", lang: "hi", ctx: { numberSource: "bill" },
    text: "Bijli ke bill pe jo number tha, wahan maine phone kiya, meter reading ke baare mein poocha.",
    answers: { Q_MONEY: "nahi", Q_SECRECY: "nahi", Q_CREDENTIAL_APP: "nahi" } },
  { id: "g4", kind: "genuine", lang: "en", ctx: unknownNumber,
    text: "Clinic called to remind me about the eye check-up appointment on Monday.",
    answers: { Q_MONEY: "no", Q_SECRECY: "no", Q_CREDENTIAL_APP: "no" } },
  { id: "g5", kind: "genuine", lang: "hi", ctx: unknownNumber,
    text: "Gas agency se phone tha, cylinder book ho gaya, kal aayega. Paise delivery pe dene hain.",
    answers: { Q_SECRECY: "nahi", Q_CREDENTIAL_APP: "nahi" } },
  { id: "g6", kind: "genuine", lang: "en", ctx: { inContacts: true },
    text: "My neighbour called. Society meeting is on Sunday, she asked if I am coming.",
    answers: { Q_MONEY: "no", Q_SECRECY: "no", Q_CREDENTIAL_APP: "no" } },
  { id: "g7", kind: "genuine", lang: "hi", ctx: unknownNumber,
    text: "Bank se phone aaya tha, bole loan ka offer hai, branch aake baat kijiye. Kuch nahi manga.",
    answers: { Q_MONEY: "nahi", Q_SECRECY: "nahi", Q_CREDENTIAL_APP: "nahi" } },
  { id: "g8", kind: "genuine", lang: "en", ctx: unknownNumber,
    text: "LIC agent called about my policy renewal. He said come to the office with the passbook.",
    answers: { Q_MONEY: "no", Q_SECRECY: "no", Q_CREDENTIAL_APP: "no" } },
  { id: "g9", kind: "genuine", lang: "hi", ctx: unknownNumber,
    text: "पोते के स्कूल से फ़ोन था, पेरेंट्स मीटिंग शनिवार को है।",
    answers: { Q_MONEY: "नहीं", Q_SECRECY: "नहीं", Q_CREDENTIAL_APP: "नहीं" } },
  { id: "g10", kind: "genuine", lang: "regional", ctx: unknownNumber,
    text: "Pension office la irundhu phone, life certificate November la submit pannanum sonnanga.",
    answers: { Q_MONEY: "illa", Q_SECRECY: "illa", Q_CREDENTIAL_APP: "illa" } },
  { id: "g11", kind: "genuine", lang: "regional", ctx: unknownNumber,
    text: "Doodhwala cha phone hota, udya dudh yenar nahi mhanala.",
    answers: { Q_MONEY: "nahi", Q_SECRECY: "nahi", Q_CREDENTIAL_APP: "nahi" } },
  { id: "g12", kind: "genuine", lang: "regional", ctx: unknownNumber,
    text: "Jio theke phone, recharge offer bolchilo. Ami bollam lagbe na.",
    answers: { Q_MONEY: "na", Q_SECRECY: "na", Q_CREDENTIAL_APP: "na" } },
];
