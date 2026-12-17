import { useState } from "react";
import { Check, Copy, RefreshCw, Sparkles } from "lucide-react";
import type { EnhancedPromptResult } from "../../types/studio.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface PromptEnhancerWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function PromptEnhancerWorkspace({ onSuccess, onNotify }: PromptEnhancerWorkspaceProps) {
  const [rawPrompt, setRawPrompt] = useState("A lone warrior standing on a mountain peak at dusk");
  const [targetFocus, setTargetFocus] = useState("Cinematic Lighting & Depth");
  const [artisticStyle, setArtisticStyle] = useState("Photorealistic & 3D Render");
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [result, setResult] = useState<EnhancedPromptResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleEnhance = async () => {
    if (!rawPrompt.trim()) {
      onNotify({ type: "error", title: "Empty Prompt", description: "Please enter a base prompt." });
      return;
    }

    setIsEnhancing(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/enhance-prompt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          rawPrompt: rawPrompt.trim(),
          targetFocus,
          artisticStyle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Enhancement failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Prompt Enhanced",
        description: "Generated 4 optimized generator variations · 1 credit used.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Enhancement failed.";
      onNotify({ type: "error", title: "Enhancer Error", description: msg });
    } finally {
      setIsEnhancing(false);
    }
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      onNotify({ type: "success", title: "Copied to Clipboard" });
    } catch {
      onNotify({ type: "error", title: "Copy Failed" });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input Form Column */}
      <div className="lg:col-span-5 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <label htmlFor="raw-prompt-input" className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
            Raw Idea or Basic Prompt
          </label>
          <textarea
            id="raw-prompt-input"
            rows={4}
            value={rawPrompt}
            onChange={(e) => setRawPrompt(e.target.value)}
            placeholder="e.g. Cyberpunk girl in neon street with cyber katana"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Enhancement Focus
          </label>
          <select
            value={targetFocus}
            onChange={(e) => setTargetFocus(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-2.5 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <option>Cinematic Lighting & Depth</option>
            <option>Hyper-Detailed Textures & Materials</option>
            <option>Action & Spatial Composition</option>
            <option>Surreal Mood & Atmospheric Mist</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Aesthetic Style
          </label>
          <select
            value={artisticStyle}
            onChange={(e) => setArtisticStyle(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-2.5 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <option>Photorealistic & 3D Render</option>
            <option>High-Fashion Editorial</option>
            <option>Anime & Manga Masterpiece</option>
            <option>Architectural Concept</option>
            <option>Dark Sci-Fi Cyberpunk</option>
          </select>
        </div>

        <button
          type="button"
          disabled={isEnhancing || !rawPrompt.trim()}
          onClick={() => void handleEnhance()}
          className="btn-luxury-hover mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          {isEnhancing ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-sky-300" />
              <span>Architecting Prompts (1 credit)...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-sky-300" />
              <span>Enhance Prompt (1 credit)</span>
            </>
          )}
        </button>
      </div>

      {/* Output Results Column */}
      <div className="lg:col-span-7 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            Engine Variations & Technical Parameters
          </span>
          {result && <span className="text-xs text-slate-400 font-mono">4 Variations Ready</span>}
        </div>

        {!result ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#05060b] p-8 text-center text-slate-400">
            <Sparkles className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm">No enhanced prompts yet.</p>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              Enter a basic prompt to generate 4 variations tuned for Midjourney, Flux, 3D Octane, and Minimalist prompts.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Variation Cards */}
            {[
              { key: "midjourney", label: "Midjourney v6", content: result.variations.midjourney, badge: "Atmospheric" },
              { key: "flux", label: "Flux.1", content: result.variations.flux, badge: "Photoreal Prose" },
              { key: "octane3d", label: "Octane 3D", content: result.variations.octane3d, badge: "Volumetric Depth" },
              { key: "minimalist", label: "Minimalist", content: result.variations.minimalist, badge: "High Signal" },
            ].map((v) => (
              <div key={v.key} className="rounded-xl border border-white/10 bg-[#05060b] p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-sky-300">{v.label}</span>
                    <span className="text-[11px] text-slate-400">· {v.badge}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyToClipboard(v.content, v.key)}
                    className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white"
                  >
                    {copiedKey === v.key ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-sky-300" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-200 select-all">{v.content}</p>
              </div>
            ))}

            {/* Technical Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Recommended Aspect</span>
                <span className="font-mono text-slate-200">{result.suggestedAspectRatio}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Lighting Architecture</span>
                <span className="text-slate-200 truncate block">{result.lightingStyle}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Camera & Lens</span>
                <span className="text-slate-200 truncate block">{result.cameraSettings}</span>
              </div>
            </div>

            {/* Negative Prompt */}
            <div className="rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="text-rose-300 font-semibold text-[11px]">Negative Prompt Safeguards</span>
                <button
                  type="button"
                  onClick={() => void copyToClipboard(result.negativePrompt, "negative")}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  {copiedKey === "negative" ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="font-mono text-[11px] text-rose-200/80 leading-relaxed select-all">
                {result.negativePrompt}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
