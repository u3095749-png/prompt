import { useState } from "react";
import { Check, Copy, Download, RefreshCw, Shield, Sparkles } from "lucide-react";
import type { LogoResult } from "../../types/studio.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface LogoMakerWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

const LOGO_STYLES = [
  "Futuristic 3D Monolith",
  "Minimalist Geometric Glyphs",
  "Cyber Shield Emblem",
  "Prismatic Glass Identity",
];

export function LogoMakerWorkspace({ onSuccess, onNotify }: LogoMakerWorkspaceProps) {
  const [brandName, setBrandName] = useState("VORTEX AI");
  const [industry, setIndustry] = useState("AI Computing & Quantum Robotics");
  const [logoStyle, setLogoStyle] = useState("Futuristic 3D Monolith");
  const [colorPreference, setColorPreference] = useState("Electric Cyan & Titanium Silver");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<LogoResult | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleGenerateLogo = async () => {
    if (!brandName.trim()) {
      onNotify({ type: "error", title: "Brand Name Required", description: "Please enter your brand name." });
      return;
    }

    setIsGenerating(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/make-logo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          brandName: brandName.trim(),
          industry,
          logoStyle,
          colorPreference,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Logo generation failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Logo Identity Created",
        description: `Generated mark for ${data.brandName} · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Logo generation failed.";
      onNotify({ type: "error", title: "Logo Maker Error", description: msg });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyVectorPrompt = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.vectorPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1600);
      onNotify({ type: "success", title: "Vector Blueprint Copied" });
    } catch {
      onNotify({ type: "error", title: "Copy Failed" });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <label htmlFor="logo-brand-input" className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
            Brand or Project Name
          </label>
          <input
            id="logo-brand-input"
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="e.g. Nexus Dynamics"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <div>
          <label htmlFor="logo-industry-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Industry or Domain
          </label>
          <input
            id="logo-industry-input"
            type="text"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g. Autonomous Aerospace, BioTech"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Brand Identity Aesthetic
          </label>
          <div className="mt-2 flex flex-col gap-2">
            {LOGO_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setLogoStyle(style)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium text-left transition-all ${
                  logoStyle === style
                    ? "border border-sky-400/50 bg-sky-500/15 text-sky-100"
                    : "border border-white/10 bg-[#05060b] text-slate-400 hover:text-white"
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="logo-color-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Color Palette Focus
          </label>
          <input
            id="logo-color-input"
            type="text"
            value={colorPreference}
            onChange={(e) => setColorPreference(e.target.value)}
            placeholder="e.g. Electric Cyan, Cobalt, Royal Violet, Silver"
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <button
          type="button"
          disabled={isGenerating || !brandName.trim()}
          onClick={() => void handleGenerateLogo()}
          className="btn-luxury-hover mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-sky-300" />
              <span>Generating Brand Identity (2 credits)...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-sky-300" />
              <span>Generate AI Logo (2 credits)</span>
            </>
          )}
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Brand Emblem &amp; Identity Sheet
            </span>
            {result && <span className="text-xs text-slate-400 font-mono">{result.brandName}</span>}
          </div>

          <div className="mt-4 flex min-h-[380px] items-center justify-center rounded-xl border border-white/10 bg-[#05060b] overflow-hidden p-6">
            {!result ? (
              <div className="p-8 text-center text-slate-400">
                <Shield className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Enter your brand name to generate modern symbols.</p>
                <p className="text-xs text-slate-400 mt-1">Includes 3D render, SVG vector blueprint, and palette codes.</p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center gap-4">
                <img
                  src={result.logoImageUrl}
                  alt={`${result.brandName} Logo`}
                  className="max-h-[280px] w-full object-contain rounded-xl"
                />

                <div className="w-full rounded-xl border border-white/10 bg-[#080b14] p-3 text-xs">
                  <span className="text-slate-400 block text-[11px] mb-1">Concept Architecture</span>
                  <p className="text-slate-200">{result.conceptSummary}</p>
                </div>

                <div className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#080b14] p-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-[11px]">Brand Palette:</span>
                    <div className="flex items-center gap-1.5">
                      {result.colorPalette.map((col, idx) => (
                        <div key={idx} className="flex items-center gap-1">
                          <span className="h-3.5 w-3.5 rounded-full border border-white/20" style={{ backgroundColor: col }} />
                          <span className="font-mono text-[10px] text-slate-300">{col}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyVectorPrompt()}
                    className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-white"
                  >
                    {copiedPrompt ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedPrompt ? "Copied" : "Copy Vector Prompt"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <a
              href={result.logoImageUrl}
              download={`${result.brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-logo.${result.logoImageUrl.startsWith("data:image/svg") ? "svg" : "png"}`}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Download className="h-4 w-4" />
              Download Logo Package
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
