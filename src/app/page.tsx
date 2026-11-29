import Link from "next/link";
import { ArrowRight, Ear, Gavel, Lock, PhoneCall, ServerOff, WifiOff } from "lucide-react";
import { LANGUAGE_NAMES } from "@/lib/i18n";
import { LANGS } from "@/lib/types";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { CountUp } from "@/components/landing/CountUp";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { Reveal } from "@/components/landing/Reveal";
import { GIcon } from "@/components/motion/GIcon";
import { Mascot } from "@/components/motion/Mascot";

// The landing page is a Server Component, prerendered at build time. Only the small
// animated islands (hero phone, mascot, counters, icons) hydrate in the browser.

function DemoButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/demo"
      className={`group inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-7 text-[17px] font-semibold text-white shadow-[0_14px_40px_-14px_rgb(23_20_42/0.7)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-14px_rgb(23_20_42/0.7)] ${className}`}
    >
      Try the live demo
      <ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

const STEPS = [
  { icon: "phone", n: "1", title: "Touch", text: "One big red button on every call." },
  { icon: "mic", n: "2", title: "Speak", text: "The caller is on hold. Tell Ruko what they said." },
  { icon: "shield", n: "3", title: "Know", text: "A calm verdict from fixed rules. Family is alerted." },
] as const;

const FACT_CHIPS = ["“CBI se bol raha hoon”", "“paise bhejo”", "“kisi ko mat batana”", "“AnyDesk download karo”", "“phone mat kaatna”"];

export default function Home() {
  return (
    <div className="relative overflow-x-clip">
      {/* Soft background blobs */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px]" aria-hidden="true">
        <div className="absolute -top-40 -left-40 size-[520px] rounded-full bg-[#ffd9cf] blur-3xl" />
        <div className="absolute top-20 -right-40 size-[520px] rounded-full bg-[#e5defe] blur-3xl" />
      </div>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Wordmark />
        <nav className="flex items-center gap-2 text-[15px] font-medium">
          <a href="#how" className="hidden rounded-full px-4 py-2 hover:bg-black/5 sm:inline">How it works</a>
          <Link href="/demo" className="rounded-full bg-white px-4 py-2 font-semibold shadow-sm ring-1 ring-black/5 hover:bg-white/80">
            Demo
          </Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-6 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-12">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-muted-foreground shadow-sm ring-1 ring-black/5">
              <span className="size-2 rounded-full bg-coral" /> For India&apos;s elders · 11 languages
            </p>
            <h1 className="mt-5 font-heading text-[clamp(44px,7vw,80px)] font-extrabold leading-[0.98] tracking-[-0.03em]">
              A <span className="text-gradient">stop button</span> inside every call.
            </h1>
            <p className="mt-5 max-w-[34ch] text-[clamp(18px,2.2vw,22px)] leading-relaxed text-muted-foreground">
              Scammer on hold. You speak, in your language. Ruko tells you the truth, and tells your family.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <DemoButton />
              <a href="#how" className="min-h-14 rounded-full px-5 py-4 text-[16px] font-semibold hover:bg-black/5">
                See how
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-muted-foreground">
              <li>✓ No sign-up</li>
              <li>✓ Works without API keys</li>
              <li>✓ Speak or tap</li>
            </ul>
          </Reveal>
          <Reveal delay={0.15} className="relative">
            <HeroPhone />
            <div className="absolute -bottom-6 -left-2 hidden animate-float sm:block lg:-left-10">
              <div className="relative">
                <Mascot mood="happy" className="size-36" />
                <span className="absolute -top-4 left-24 rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[15px] font-bold whitespace-nowrap shadow-lg">
                  रुको! Let me check.
                </span>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Steps */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-10 px-5 pb-24">
          <Reveal>
            <h2 className="text-center font-heading text-[clamp(32px,4.5vw,52px)] font-extrabold tracking-tight">Three seconds. Three steps.</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <article className="group relative h-full overflow-hidden rounded-[32px] bg-white p-7 shadow-[0_20px_60px_-30px_rgb(23_20_42/0.35)] ring-1 ring-black/5 transition hover:-translate-y-1">
                  <span className="absolute top-4 right-6 font-heading text-[80px] font-extrabold leading-none text-black/[0.04]">{s.n}</span>
                  <span className="grid size-16 place-items-center rounded-2xl bg-[#fff1ee]">
                    <GIcon name={s.icon} size={40} color="#E5383F" />
                  </span>
                  <h3 className="mt-5 font-heading text-[26px] font-bold">{s.title}</h3>
                  <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{s.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Stats */}
        <section className="bg-ink py-20 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 text-center md:grid-cols-3">
            <Reveal>
              <p className="font-heading text-[clamp(40px,5vw,60px)] font-extrabold tracking-tight whitespace-nowrap">
                <CountUp to={297727} />
              </p>
              <p className="mt-1 text-[16px] text-white/70">digital-arrest complaints, 2022 – May 2026</p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="font-heading text-[clamp(40px,5vw,60px)] font-extrabold tracking-tight whitespace-nowrap text-[#ff8a80]">
                <CountUp to={4057.7} decimals={1} prefix="₹" suffix=" cr" />
              </p>
              <p className="mt-1 text-[16px] text-white/70">lost by families</p>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="font-heading text-[clamp(40px,5vw,60px)] font-extrabold tracking-tight whitespace-nowrap text-amber">0</p>
              <p className="mt-1 text-[16px] text-white/70">“digital arrests” in Indian law</p>
            </Reveal>
          </div>
        </section>

        {/* How it decides */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <Reveal>
            <h2 className="text-center font-heading text-[clamp(32px,4.5vw,52px)] font-extrabold tracking-tight">Rules decide. Not a guess.</h2>
            <p className="mx-auto mt-3 max-w-[46ch] text-center text-[18px] text-muted-foreground">
              AI only listens for facts. Six fixed rules give the verdict, the same way every time.
            </p>
          </Reveal>
          <div className="mt-14 grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <Reveal>
              <ul className="flex flex-wrap justify-center gap-2 lg:flex-col lg:items-end">
                {FACT_CHIPS.map((c) => (
                  <li key={c} className="rounded-full bg-white px-4 py-2 text-[15px] font-medium shadow-sm ring-1 ring-black/5">
                    {c}
                  </li>
                ))}
              </ul>
            </Reveal>
            <ArrowRight className="mx-auto hidden size-8 text-black/25 lg:block" aria-hidden="true" />
            <Reveal delay={0.1}>
              <div className="mx-auto flex max-w-xs flex-col items-center rounded-[32px] bg-white p-7 text-center shadow-[0_20px_60px_-30px_rgb(23_20_42/0.35)] ring-1 ring-black/5">
                <span className="grid size-16 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
                  <Gavel className="size-8" aria-hidden="true" />
                </span>
                <p className="mt-4 font-heading text-[22px] font-bold">6 hard rules + a score</p>
                <p className="mt-1 text-[15px] text-muted-foreground">Police + money → scam. OTP → scam. A courier&apos;s delivery OTP → careful.</p>
              </div>
            </Reveal>
            <ArrowRight className="mx-auto hidden size-8 text-black/25 lg:block" aria-hidden="true" />
            <Reveal delay={0.2}>
              <div className="flex flex-col gap-3">
                {[
                  ["धोखा · SCAM", "bg-[#fef3f2] text-[#b42318] ring-[#fda29b]"],
                  ["CAN BE A SCAM", "bg-[#fffaeb] text-[#8a3a05] ring-[#fec84b]"],
                  ["NO KNOWN PATTERN", "bg-[#eff8ff] text-[#175cd3] ring-[#b2ddff]"],
                ].map(([label, cls]) => (
                  <p key={label} className={`rounded-2xl px-5 py-4 font-heading text-[20px] font-extrabold ring-2 ${cls}`}>
                    {label}
                  </p>
                ))}
                <p className="text-[13px] text-muted-foreground">Never green. Ruko never says “safe”.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Languages */}
        <section className="overflow-hidden border-y border-black/5 bg-white py-8" aria-label="Languages">
          <div className="flex w-max animate-marquee gap-10 pr-10 font-heading text-[clamp(26px,4vw,40px)] font-bold text-black/80">
            {[...LANGS, ...LANGS].map((l, i) => (
              <span key={i} className="whitespace-nowrap" aria-hidden={i >= LANGS.length}>
                {LANGUAGE_NAMES[l].native}
                <span className="ml-10 text-coral">•</span>
              </span>
            ))}
          </div>
        </section>

        {/* Privacy & reliability */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { Icon: Ear, title: "Caller can't hear", text: "Ruko listens only while the call is on hold." },
              { Icon: Lock, title: "Nothing recorded", text: "No audio, no transcripts. Facts only, 30 minutes." },
              { Icon: WifiOff, title: "Works offline", text: "The same rules run on the phone." },
              { Icon: ServerOff, title: "Works without keys", text: "Browser voice and keyword rules by default." },
            ].map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <div className="h-full rounded-[28px] bg-white/70 p-6 ring-1 ring-black/5">
                  <Icon className="size-7 text-[#6E56CF]" aria-hidden="true" />
                  <p className="mt-4 text-[18px] font-bold">{title}</p>
                  <p className="mt-1 text-[15px] text-muted-foreground">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-5 pb-20">
          <Reveal>
            <div className="relative mx-auto flex max-w-5xl flex-col items-center overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-center text-white">
              <div className="aurora opacity-70" aria-hidden="true" />
              <Mascot mood="happy" className="relative size-40" />
              <h2 className="relative mt-2 font-heading text-[clamp(30px,4.5vw,48px)] font-extrabold tracking-tight">See Ruko stop a scam.</h2>
              <p className="relative mt-2 text-[18px] text-white/75">60 seconds. Best on your phone.</p>
              <Link
                href="/demo"
                className="group relative mt-8 inline-flex min-h-14 items-center gap-2 rounded-full bg-white px-7 text-[17px] font-semibold text-ink transition hover:-translate-y-0.5"
              >
                Open the demo <ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 pb-10 text-[14px] text-muted-foreground sm:flex-row">
        <span className="flex items-center gap-2">
          <LogoMark className="size-6" /> Ruko · a prototype, not a real phone app
        </span>
        <span className="flex items-center gap-2">
          <PhoneCall className="size-4" aria-hidden="true" /> Scammed? Call <b className="text-foreground">1930</b> ·
          <a href="https://cybercrime.gov.in" className="underline underline-offset-2" rel="noreferrer" target="_blank">
            cybercrime.gov.in
          </a>
        </span>
      </footer>
    </div>
  );
}
