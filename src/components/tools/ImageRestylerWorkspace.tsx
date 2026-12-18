import { useRef, useState } from "react";
import { Download, Palette, Sparkles, Upload } from "lucide-react";
import type { RestyledImageResult } from "../../types/studio.ts";
import { fileToDataUrl, getDataUrlMimeType, validateImageFile } from "../../utils/imageHelpers.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface ImageRestylerWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

const STYLES = [
  "Cyberpunk Hologram",
  "Anime Studio Ghibli",
  "Dark Titanium Luxury",
  "Classic Oil Painting",
  "Low-Poly Isometric 3D",
  "Noir Detective Film",
];

export function ImageRestylerWorkspace({ onSuccess, onNotify }: ImageRestylerWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ dataUrl: string; base64: string; mime: string } | null>(null);
  const [targetStyle, setTargetStyle] = useState("Cyberpunk Hologram");
  const [isRestyling, setIsRestyling] = useState(false);
  const [result, setResult] = useState<RestyledImageResult | null>(null);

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

  const handleRestyle = async () => {
    if (!selectedImage) {
      onNotify({ type: "info", title: "Upload Image", description: "Please upload an image to restyle." });
      return;
    }

    setIsRestyling(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/restyle-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mime,
          targetStyle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Restyling failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({
        type: "success",
        title: "Image Restyled",
        description: `Transformed into ${targetStyle} · 2 credits used.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Restyling failed.";
      onNotify({ type: "error", title: "Restyle Error", description: msg });
    } finally {
      setIsRestyling(false);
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
              <p className="text-xs font-semibold text-slate-200">Upload Reference Image</p>
              <p className="text-[11px] text-slate-400 mt-1">Portraits, landscapes, cars, or architecture</p>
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
            Target Art Movement
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setTargetStyle(style)}
                className={`rounded-xl px-3 py-2 text-xs font-medium text-left transition-all ${
                  targetStyle === style
                    ? "border border-sky-400/50 bg-sky-500/15 text-sky-100"
                    : "border border-white/10 bg-[#05060b] text-slate-400 hover:text-white"
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={isRestyling || !selectedImage}
          onClick={() => void handleRestyle()}
          className="btn-luxury-hover mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-sky-300" />
          <span>{isRestyling ? "Transferring Style (2 credits)..." : "Restyle Image (2 credits)"}</span>
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Restyled Studio Canvas
            </span>
            {result && <span className="text-xs text-sky-300 font-mono">{result.targetStyle}</span>}
          </div>

          <div className="mt-4 flex min-h-[380px] items-center justify-center rounded-xl border border-white/10 bg-[#05060b] overflow-hidden p-4">
            {!result ? (
              <div className="p-8 text-center text-slate-400">
                <Palette className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Upload an image to apply neural restyling.</p>
                <p className="text-xs text-slate-400 mt-1">Preserves key identity and pose while reimagining aesthetics.</p>
              </div>
            ) : (
              <div className="w-full flex flex-col gap-4">
                <img
                  src={result.restyledImageUrl}
                  alt={result.targetStyle}
                  className="max-h-[340px] w-full object-contain mx-auto rounded-xl"
                />

                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3 text-xs">
                  <span className="text-slate-400 block text-[11px] mb-0.5">Applied Neural Technique</span>
                  <p className="text-slate-200">{result.appliedTechnique}</p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3 text-xs">
                  <span className="text-slate-400 block text-[11px] mb-0.5">Restyle Generation Prompt</span>
                  <p className="font-mono text-sky-200/90 text-[11px]">{result.generatedPrompt}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <a
              href={result.restyledImageUrl}
              download="restyled-artwork.png"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Download className="h-4 w-4" />
              Download Artwork
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
