// Family alert text: a Hindi block, then an English block (Plan.MD 5.4 / 8.14).
// Shared so the browser can show the exact preview the family would receive.

import { PLAYBOOKS, SIGNAL_WORDS } from "./risk/playbooks";
import type { PlaybookId, Risk } from "./types";

export type ElderChoice = "disconnected" | "returned" | "on_hold" | "called_family" | "called_1930" | "pending";

export interface AlertInput {
  risk: Risk;
  elderName: string;
  callerNumber: string;
  inContacts: boolean | null;
  playbook: PlaybookId;
  firedSignals: string[];
  moneySent: boolean;
  elderChoice: ElderChoice;
  at: Date;
}

const CHOICE: Record<ElderChoice, { en: string; hi: string }> = {
  disconnected: { en: "Disconnected", hi: "फ़ोन काट दिया" },
  returned: { en: "Returned to the call", hi: "कॉल पर वापस गए" },
  on_hold: { en: "Still on hold", hi: "अभी होल्ड पर" },
  called_family: { en: "Calling you", hi: "आपको फ़ोन कर रहे हैं" },
  called_1930: { en: "Calling 1930", hi: "1930 पर फ़ोन कर रहे हैं" },
  pending: { en: "Still deciding", hi: "अभी तय कर रहे हैं" },
};

export function choiceWords(c: ElderChoice) {
  return CHOICE[c];
}

export function istTime(d: Date): string {
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
}

export function buildAlertText(a: AlertInput): string {
  const pb = PLAYBOOKS[a.playbook];
  const words = a.firedSignals.filter((k) => SIGNAL_WORDS[k]).slice(0, 4);
  const time = istTime(a.at);
  const contacts = a.inContacts === null ? null : a.inContacts;
  const head = a.moneySent ? "MONEY SENT · " : "";

  const hi = [
    `${a.moneySent ? "पैसे भेज दिए · " : ""}रुको अलर्ट - ${a.risk}`,
    `${a.elderName} ने ${time} बजे एक कॉल के दौरान रुको इस्तेमाल किया।`,
    `कॉलर नंबर: ${a.callerNumber}${contacts === false ? " (संपर्कों में नहीं)" : ""}`,
    `तरीका: ${pb.label.hi}`,
    words.length ? `संकेत: ${words.map((k) => SIGNAL_WORDS[k].hi).join(", ")}` : null,
    `पैसे भेजे: ${a.moneySent ? "हाँ" : "नहीं"}`,
    `उनका फ़ैसला: ${CHOICE[a.elderChoice].hi}`,
    a.moneySent ? "अभी 1930 पर रिपोर्ट करने में मदद कीजिए।" : "कृपया उन्हें अभी फ़ोन कीजिए।",
  ];
  const en = [
    `${head}RUKO ALERT - ${a.risk}`,
    `${a.elderName} used Ruko during a call at ${time} IST.`,
    `Caller number: ${a.callerNumber}${contacts === false ? " (not in contacts)" : ""}`,
    `Pattern: ${pb.label.en}`,
    words.length ? `Signals: ${words.map((k) => SIGNAL_WORDS[k].en).join(", ")}` : null,
    `Money sent: ${a.moneySent ? "Yes" : "No"}`,
    `Their choice: ${CHOICE[a.elderChoice].en}`,
    a.moneySent ? "Help them report to 1930 now (golden hour)." : "Please call them now.",
  ];
  return [...hi, "", ...en].filter((l) => l !== null).join("\n");
}

export function buildChoiceUpdate(elderName: string, choice: ElderChoice): string {
  return `रुको: ${elderName} — ${CHOICE[choice].hi}\nRuko: ${elderName} — ${CHOICE[choice].en}`;
}
