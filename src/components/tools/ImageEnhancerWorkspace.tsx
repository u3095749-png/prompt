import { useRef, useState } from "react";
import { Download, Sliders, Sparkles, Upload } from "lucide-react";
import type { EnhancedImageResult } from "../../types/studio.ts";
import { fileToDataUrl, getDataUrlMimeType, validateImageFile } from "../../utils/imageHelpers.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface ImageEnhancerWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function ImageEnhancerWorkspace({ onSuccess, onNotify }: ImageEnhancerWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ dataUrl: string; base64: string; mime: string } | null>(null);
  const [targetEnhancement, setTargetEnhancement] = useState("Clarity & Dynamic Range");
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [result, setResult] = useState<EnhancedImageResult | null>(null);

  const handleFileChange = async (file: File) => {
    const errorMsg = validateImageFile(file);
    if (errorMsg) {
      onNotify({ type: "error", title: "Invalid File", description: errorMsg });
      return;
    }

    try {
      const dataUrl = await fileToDataUrl(file);
      const base64 = dataUrl.split(",")[1] || "";
      setSelectedImage({ dataUrl, base64, mime: getDataUrlMimeType(dataUrl, file.type || "image/jpeg") });
      setResult(null);
    } catch {
      onNotify({ type: "error", title: "Upload Failed" });
    }
  };

  const handleEnhance = async () => {
    if (!selectedImage) {
      onNotify({ type: "info", title: "Select Image", description: "Please upload an image to enhance." });
      return;
    }

    setIsEnhancing(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/enhance-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mime,
          targetEnhancement,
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
        title: "Image Remastered",
        description: `Enhanced with ${targetEnhancement} · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Enhancement failed.";
      onNotify({ type: "error", title: "Enhancer Error", description: msg });
    } finally {
      setIsEnhancing(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileChange(f);
        }}
      />

      {/* Control Column */}
      <div className="lg:col-span-5 flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
            Source Image
          </span>
          {!selectedImage ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-violet-500/30 bg-[#05060b] p-8 text-center transition-colors hover:border-sky-400"
            >
              <Upload className="h-8 w-8 text-sky-400 mb-2" />
              <p className="text-xs font-semibold text-slate-200">Upload Reference Image</p>
              <p className="text-[11px] text-slate-400 mt-1">JPG, PNG, or WEBP up to 10 MB</p>
            </button>
          ) : (
            <div className="mt-2 relative rounded-xl border border-white/10 bg-[#05060b] overflow-hidden p-2">
              <img
                src={selectedImage.dataUrl}
                alt="Source preview"
                className="max-h-52 w-full object-contain mx-auto rounded-lg"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 text-xs text-sky-300 hover:text-white"
              >
                Change Image
              </button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Enhancement Target
          </label>
          <div className="mt-2 grid grid-cols-1 gap-2">
            {[
              "Clarity & Dynamic Range",
              "Specular Highlights & Shadows",
              "Sub-surface Texture Restoration",
              "Studio Color Balancing",
            ].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTargetEnhancement(mode)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                  targetEnhancement === mode
                    ? "border border-sky-400/50 bg-sky-500/15 text-sky-100"
                    : "border border-white/10 bg-[#05060b] text-slate-300 hover:text-white"
                }`}
              >
                <span>{mode}</span>
                <Sliders className="h-3.5 w-3.5 text-slate-400" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={isEnhancing || !selectedImage}
          onClick={() => void handleEnhance()}
          className="btn-luxury-hover mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-sky-300" />
          <span>{isEnhancing ? "Remastering Details (2 credits)..." : "Enhance Image (2 credits)"}</span>
        </button>
      </div>

      {/* Output Column */}
      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Enhanced Visual Canvas & Diagnostics
            </span>
            {result && <span className="text-xs text-emerald-400 font-mono">Remaster Complete</span>}
          </div>

          <div className="mt-4 flex min-h-[380px] items-center justify-center rounded-xl border border-white/10 bg-[#05060b] overflow-hidden p-4">
            {!result ? (
              <div className="p-8 text-center text-slate-400">
                <Sparkles className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Upload an image to start remastering.</p>
                <p className="text-xs text-slate-400 mt-1">Recovers shadows, specular range, and texture fidelity.</p>
              </div>
            ) : (
              <div className="w-full flex flex-col gap-4">
                <img
                  src={result.enhancedImageUrl}
                  alt="Enhanced output"
                  className="max-h-[340px] w-full object-contain mx-auto rounded-xl"
                />

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#080b14] p-3">
                    <span className="text-slate-400 block text-[11px]">Color Grade Balance</span>
                    <span className="text-slate-200 font-medium">{result.analysis.colorGrade}</span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#080b14] p-3">
                    <span className="text-slate-400 block text-[11px]">Dynamic Range Lift</span>
                    <span className="text-slate-200 font-medium">{result.analysis.lightingAdjustment}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3 text-xs">
                  <span className="text-slate-400 block text-[11px] mb-1">Reconstruction Blueprint</span>
                  <p className="text-slate-200 font-mono text-[11px]">{result.reconstructionPrompt}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <a
              href={result.enhancedImageUrl}
              download="enhanced-image.png"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Download className="h-4 w-4" />
              Download Remastered Image
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
