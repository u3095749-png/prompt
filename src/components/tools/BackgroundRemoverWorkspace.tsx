import { useRef, useState } from "react";
import { Download, Layers, Sparkles, Upload } from "lucide-react";
import type { BackgroundRemovedResult } from "../../types/studio.ts";
import { fileToDataUrl, getDataUrlMimeType, validateImageFile } from "../../utils/imageHelpers.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface BackgroundRemoverWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

const BACKDROP_STYLES = [
  "Transparent PNG",
  "Studio Obsidian (#05060B)",
  "Cyber Indigo Radial",
  "Platinum Minimalist (#0F172A)",
];

export function BackgroundRemoverWorkspace({ onSuccess, onNotify }: BackgroundRemoverWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ dataUrl: string; base64: string; mime: string } | null>(null);
  const [backgroundStyle, setBackgroundStyle] = useState("Transparent PNG");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<BackgroundRemovedResult | null>(null);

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

  const handleRemoveBackground = async () => {
    if (!selectedImage) {
      onNotify({ type: "info", title: "Select Image", description: "Please upload an image first." });
      return;
    }

    setIsProcessing(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/remove-background", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mime,
          backgroundStyle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Background isolation failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Subject Cutout Ready",
        description: `Isolated ${data.detectedSubject || "subject"} · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Isolation failed.";
      onNotify({ type: "error", title: "Isolation Error", description: msg });
    } finally {
      setIsProcessing(false);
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
              <p className="text-xs font-semibold text-slate-200">Upload Image to Isolate</p>
              <p className="text-[11px] text-slate-400 mt-1">People, products, animals, or objects</p>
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
            Replacement Backdrop
          </label>
          <div className="mt-2 flex flex-col gap-2">
            {BACKDROP_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setBackgroundStyle(style)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all ${
                  backgroundStyle === style
                    ? "border border-sky-400/50 bg-sky-500/15 text-sky-100"
                    : "border border-white/10 bg-[#05060b] text-slate-300 hover:text-white"
                }`}
              >
                <span>{style}</span>
                <Layers className="h-3.5 w-3.5 text-slate-400" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={isProcessing || !selectedImage}
          onClick={() => void handleRemoveBackground()}
          className="btn-luxury-hover mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-sky-300" />
          <span>{isProcessing ? "Isolating Subject (2 credits)..." : "Remove Background (2 credits)"}</span>
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Cutout Viewport
            </span>
            {result && <span className="text-xs text-sky-300 font-mono">{result.edgeQuality}</span>}
          </div>

          <div
            className={`mt-4 flex min-h-[380px] items-center justify-center rounded-xl border border-white/10 overflow-hidden p-4 ${
              backgroundStyle === "Transparent PNG"
                ? "bg-[linear-gradient(45deg,#0e1322_25%,transparent_25%),linear-gradient(-45deg,#0e1322_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#0e1322_75%),linear-gradient(-45deg,transparent_75%,#0e1322_75%)] bg-[size:20px_20px] bg-[#070912]"
                : backgroundStyle === "Cyber Indigo Radial"
                  ? "bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.25)_0%,#05060b_80%)]"
                  : "bg-[#05060b]"
            }`}
          >
            {!result ? (
              <div className="p-8 text-center text-slate-400">
                <Layers className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Upload an image to extract subject cutout.</p>
                <p className="text-xs text-slate-400 mt-1">High-precision edge detection for humans, products, and graphics.</p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                <img
                  src={result.cutoutImageUrl}
                  alt={result.detectedSubject}
                  className="max-h-[360px] object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)]"
                />
                <p className="mt-3 text-xs text-slate-300 font-medium">
                  Detected: <span className="text-sky-300">{result.detectedSubject}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <a
              href={result.cutoutImageUrl}
              download="cutout-subject.png"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Download className="h-4 w-4" />
              Download Cutout (PNG)
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
