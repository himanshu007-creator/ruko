# Round 1 / Activity 3 — Impact

Hackathon: Wispr, Everyday access track. Limit 50–500 words.

---

**Who benefits, and roughly how many**

People aged 60 and older in India who answer calls from unknown numbers. India has about
150 million people aged 60+. Roughly a third use an Android phone, so about 50 million phones
are reachable. The group in live danger is smaller and measured: from 2022 to May 2026 Indians
filed 2,97,727 digital-arrest complaints and lost ₹4,057.7 crore. That is about 185 reported
complaints a day, and most victims never report. In Pune alone, senior citizens lost about
₹100 crore in 136 cases in 19 months. Second beneficiary: the adult child who is the remote tech
support and who usually finds out too late. One install protects one parent and informs one child.

**What changes compared with today**

Today the elder is alone for the only twenty minutes that matter. Isolation is the method: stay on
the call, tell nobody, pay now. A second opinion exists — the son, the bank, 1930 — but all of it
sits on the far side of a call the elder has been ordered not to end.

Ruko moves the second opinion inside the call. One touch holds the caller, so the elder can speak
freely without hanging up. Within about 75 seconds they hear, in their own language, that Indian
law has no "digital arrest" and that police never ask for money on a call. The son gets the alert
in the same minute. The fear is answered while it is still happening, not in an FIR afterwards.

Today's defences miss this case. Truecaller checks the number, not the person, so a new SIM
defeats it. Google's on-device scam detection in India runs only on Pixel 9 and newer phones.

**How you'd know it worked**

Prototype gate: 90% or more of 28 scripted scam stories return HIGH or MEDIUM; 10% or less of
12 genuine stories return HIGH; median touch-to-verdict is 75 seconds or less.

Pilot, 50 households, 90 days:

- Share of HIGH verdicts that end in Disconnect, not Return to call. Target 70%.
- Money sent after a HIGH verdict. Target under 5%.
- Second use: elders who touch Ruko again on a later unknown call. This measures trust, and it
  decides whether the product lives.
- Reports to 1930 inside one hour of a loss.

We will not claim rupees saved without a control. We will compare loss incidence with matched
non-pilot households.

**The main risk**

Ruko needs one touch from a person who has just been told to touch nothing and tell nobody. Fear
may win and the button stays unpressed. Mitigations: the family installs and tests it; the button
grows and the phone vibrates once at 90 seconds on an unknown number; Ruko asks for a story, not
a decision; and "Check a call" still works after the call ends. The second risk is a wrong "no
known pattern" reading as permission, so Ruko never calls a call safe.
