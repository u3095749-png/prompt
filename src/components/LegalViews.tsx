import { useState } from "react";
import { HelpCircle, Lock, ShieldCheck, Zap } from "lucide-react";

export function HelpCenterView() {
  const faqs = [
    {
      q: "Do I need an account or password to use Promptify AI?",
      a: "No! Promptify AI operates on a guest-first architecture. You receive free daily AI credits instantly upon opening the studio on any device without mandatory sign-ups.",
    },
    {
      q: "How do AI credits work?",
      a: "Each tool consumes a specific number of credits (e.g. 1 credit for prompt generation, 2 credits for image synthesis). Free guests receive 15 daily credits that refresh automatically every 24 hours.",
    },
    {
      q: "How do I restore my Premium purchase on a new device?",
      a: "When you upgrade to Creator Pro or Studio Ultra, we issue a secure device license key. Simply visit the Pricing page and enter your key in the 'Restore Premium Entitlement' box to activate it instantly.",
    },
    {
      q: "Are my uploaded images stored securely?",
      a: "Yes. All uploads are processed transiently through server-side secure Gemini AI calls and are never retained or used for training. Projects are saved safely in your browser's local storage.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">Support &amp; Guidance</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Help Center</h1>
        <p className="mt-3 text-sm text-slate-300">Everything you need to know about guest sessions, credits, and AI tools.</p>
      </div>

      <div className="mt-10 space-y-4">
        {faqs.map((faq, idx) => (
          <div key={idx} className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6">
            <h3 className="font-display text-base font-bold text-white">{faq.q}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PrivacyPolicyView() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 text-slate-300 text-sm leading-relaxed space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">Privacy Policy</h1>
      <p className="text-xs text-slate-400">Last updated: December 2026</p>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">1. Information We Process</h2>
        <p>
          Promptify AI operates on a privacy-first guest architecture. We do not require email registration, passwords, or personal profiles. Temporary session tokens and prompt history are stored locally on your device.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">2. Transient AI Processing</h2>
        <p>
          Images and text prompts submitted to our tools are transmitted securely via server-side encrypted connections to Google Gemini AI models for generation and analysis. Images are processed transiently and are not stored permanently on our servers.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">3. Data Security</h2>
        <p>
          We employ industry-standard encryption, rate limiting, and magic-byte validation to ensure secure interactions across all 10 creative tools.
        </p>
      </section>
    </div>
  );
}

export function TermsOfServiceView() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 text-slate-300 text-sm leading-relaxed space-y-6">
      <h1 className="font-display text-3xl font-bold text-white">Terms of Service</h1>
      <p className="text-xs text-slate-400">Effective Date: December 2026</p>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">1. Acceptance of Terms</h2>
        <p>
          By accessing Promptify AI, you agree to these Terms of Service and our Privacy Policy. All visitors may utilize guest workspace tools subject to daily credit limits.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">2. Commercial Rights</h2>
        <p>
          Outputs generated through Creator Pro and Studio Ultra tiers include commercial usage rights. Free tier generations are provided for evaluation and personal use.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-white">3. Acceptable Use</h2>
        <p>
          Users agree not to upload malicious payloads, prohibited illegal content, or attempt to bypass system rate limits.
        </p>
      </section>
    </div>
  );
}
