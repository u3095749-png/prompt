import { useState } from "react";
import { Check, Copy, Download, RefreshCw, Sparkles } from "lucide-react";
import type { SocialDesignResult } from "../../types/studio.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface SocialMakerWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

const PLATFORMS = [
  { id: "instagram", label: "Instagram Square (1:1)" },
  { id: "youtube", label: "YouTube Thumbnail (16:9)" },
  { id: "twitter", label: "Twitter / X Post (16:9)" },
  { id: "linkedin", label: "LinkedIn Professional (1:1)" },
];

export function SocialMakerWorkspace({ onSuccess, onNotify }: SocialMakerWorkspaceProps) {
  const [topic, setTopic] = useState("Announcing our next-generation AI Creative Studio release");
  const [platform, setPlatform] = useState<"instagram" | "youtube" | "twitter" | "linkedin">("instagram");
  const [tone, setTone] = useState("Sophisticated & Inspiring");
  const [audience, setAudience] = useState("AI Creators & Founders");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<SocialDesignResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      onNotify({ type: "error", title: "Topic Required", description: "Please enter a topic or announcement." });
      return;
    }

    setIsGenerating(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/social-design", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          topic: topic.trim(),
          platform,
          tone,
          audience,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Social design failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Social Asset Ready",
        description: `Generated ${platform} graphic & caption · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed.";
      onNotify({ type: "error", title: "Social Maker Error", description: msg });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
      onNotify({ type: "success", title: "Copied to Clipboard" });
    } catch {
      onNotify({ type: "error", title: "Copy Failed" });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <label htmlFor="social-topic-input" className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
            Topic or Announcement
          </label>
          <textarea
            id="social-topic-input"
            rows={3}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. New feature launch, milestone achievement, product drop"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Target Platform
          </label>
          <div className="mt-2 flex flex-col gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlatform(p.id as typeof platform)}
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium text-left transition-all ${
                  platform === p.id
                    ? "border border-sky-400/50 bg-sky-500/15 text-sky-100"
                    : "border border-white/10 bg-[#05060b] text-slate-400 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Brand Tone
          </label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-2.5 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <option>Sophisticated & Inspiring</option>
            <option>High-Energy & Bold</option>
            <option>Minimalist & Authoritative</option>
            <option>Futuristic & Tech-Forward</option>
          </select>
        </div>

        <button
          type="button"
          disabled={isGenerating || !topic.trim()}
          onClick={() => void handleGenerate()}
          className="btn-luxury-hover mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-sky-300" />
              <span>Crafting Social Asset (2 credits)...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-sky-300" />
              <span>Generate Social Asset (2 credits)</span>
            </>
          )}
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Social Graphic &amp; Copywriting Package
            </span>
            {result && <span className="text-xs text-slate-400 font-mono uppercase">{result.platform}</span>}
          </div>

          <div className="mt-4 flex min-h-[380px] flex-col gap-4 rounded-xl border border-white/10 bg-[#05060b] p-4 text-xs">
            {!result ? (
              <div className="p-8 text-center text-slate-400 my-auto">
                <Sparkles className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Enter a topic to generate platform-ready graphics and captions.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 overflow-y-auto max-h-[440px] pr-1">
                <img
                  src={result.graphicUrl}
                  alt={result.headline}
                  className="max-h-[260px] w-full object-contain mx-auto rounded-xl"
                />

                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-sky-300">Headline / Hook</span>
                    <button
                      type="button"
                      onClick={() => void copyText(result.headline, "head")}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      {copiedKey === "head" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="font-display text-sm font-bold text-slate-100">{result.headline}</p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-violet-300">Caption Copy</span>
                    <button
                      type="button"
                      onClick={() => void copyText(result.captionCopy + "\n\n" + result.hashtags.join(" "), "cap")}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      {copiedKey === "cap" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{result.captionCopy}</p>
                  <p className="mt-2 text-sky-300 text-[11px] font-mono">{result.hashtags.join(" ")}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <a
              href={result.graphicUrl}
              download={`${result.platform}-graphic.${result.graphicUrl.startsWith("data:image/svg") ? "svg" : "png"}`}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Download className="h-4 w-4" />
              Download Graphic Asset
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
