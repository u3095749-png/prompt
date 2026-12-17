import { useState } from "react";
import { Download, Image as ImageIcon, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import type { GeneratedImageResult } from "../../types/studio.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface ImageGeneratorWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

const STYLE_PRESETS = [
  "Cinematic 3D",
  "Cyberpunk Hologram",
  "Luxury Product",
  "Anime Masterpiece",
  "Photorealistic Macro",
];

const ASPECT_RATIOS = ["1:1", "16:9", "9:16", "4:3"];

export function ImageGeneratorWorkspace({ onSuccess, onNotify }: ImageGeneratorWorkspaceProps) {
  const [prompt, setPrompt] = useState(
    "A futuristic cybernetic explorer standing in an alien bioluminescent forest, volumetric sapphire light rays, titanium armor details, octane 8k render",
  );
  const [stylePreset, setStylePreset] = useState("Cinematic 3D");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedImageResult | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      onNotify({ type: "error", title: "Empty Prompt", description: "Please enter an image prompt." });
      return;
    }

    setIsGenerating(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          stylePreset,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Image generation failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Image Generated",
        description: `Created with ${stylePreset} style · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed.";
      onNotify({ type: "error", title: "Generation Error", description: msg });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.imageUrl;
    a.download = `promptify-generated-${Date.now()}.${result.imageUrl.startsWith("data:image/svg") ? "svg" : "png"}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onNotify({ type: "success", title: "Artwork Downloaded" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Configuration Column */}
      <div className="lg:col-span-5 flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <label htmlFor="gen-prompt-input" className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
            Prompt Concept
          </label>
          <textarea
            id="gen-prompt-input"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to create in vivid detail..."
            className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Aesthetic Style Preset
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setStylePreset(preset)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  stylePreset === preset
                    ? "bg-gradient-to-r from-violet-600 to-sky-600 text-white shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                    : "border border-white/10 bg-white/5 text-slate-300 hover:text-white"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Aspect Ratio
          </label>
          <div className="mt-2 flex items-center gap-2">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspectRatio(ratio)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-mono font-medium transition-all ${
                  aspectRatio === ratio
                    ? "border border-sky-400/50 bg-sky-500/20 text-sky-200"
                    : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={isGenerating || !prompt.trim()}
          onClick={() => void handleGenerate()}
          className="btn-luxury-hover mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin text-sky-300" />
              <span>Synthesizing Visuals (2 credits)...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-sky-300" />
              <span>Generate AI Image (2 credits)</span>
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-slate-400">
          Guest access included · High-resolution output ready to download
        </p>
      </div>

      {/* Output Viewport Column */}
      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Studio Render Canvas
            </span>
            {result && (
              <span className="text-xs text-slate-400 font-mono">
                {result.aspectRatio} · {result.stylePreset}
              </span>
            )}
          </div>

          <div className="mt-4 flex min-h-[380px] items-center justify-center rounded-xl border border-white/10 bg-[#05060b] overflow-hidden">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-3 p-8 text-center">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-500/10 shadow-[0_0_30px_rgba(56,189,248,0.3)]">
                  <Wand2 className="h-7 w-7 animate-pulse text-sky-300" />
                </div>
                <p className="text-sm font-medium text-slate-200">Rendering high-dimensional scene</p>
                <p className="text-xs text-slate-400">Calculating lighting, reflections, and sub-surface details...</p>
              </div>
            ) : result ? (
              <div className="relative group w-full h-full flex items-center justify-center">
                <img
                  src={result.imageUrl}
                  alt={result.prompt}
                  referrerPolicy="no-referrer"
                  className="max-h-[460px] w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-slate-400">
                <ImageIcon className="h-10 w-10 text-slate-600" />
                <p className="text-sm">No artwork generated yet.</p>
                <p className="text-xs text-slate-400">Enter a prompt and hit Generate to view live studio output.</p>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <p className="line-clamp-2 max-w-md text-xs text-slate-300">{result.prompt}</p>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 shrink-0"
            >
              <Download className="h-4 w-4" />
              Download Full Res
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
