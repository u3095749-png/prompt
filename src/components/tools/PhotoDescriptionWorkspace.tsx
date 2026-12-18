import { useRef, useState } from "react";
import { Copy, Download, FileText, Sparkles, Upload } from "lucide-react";
import type { PhotoDescriptionResult } from "../../types/studio.ts";
import { fileToDataUrl, getDataUrlMimeType, validateImageFile } from "../../utils/imageHelpers.ts";
import { getOrCreateGuestSessionId } from "../../utils/sessionManager.ts";

interface PhotoDescriptionWorkspaceProps {
  onSuccess: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function PhotoDescriptionWorkspace({ onSuccess, onNotify }: PhotoDescriptionWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ dataUrl: string; base64: string; mime: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<PhotoDescriptionResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  const handleDescribe = async () => {
    if (!selectedImage) {
      onNotify({ type: "info", title: "Select Image", description: "Please upload an image first." });
      return;
    }

    setIsAnalyzing(true);
    try {
      const sessionId = getOrCreateGuestSessionId();
      const res = await fetch("/api/tools/photo-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-guest-session-id": sessionId,
        },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mime,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Description analysis failed.");
      }

      setResult(data);
      onSuccess();
      onNotify({ type: "success", title: "Metadata Generated", description: "1 credit used." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Description failed.";
      onNotify({ type: "error", title: "Description Error", description: msg });
    } finally {
      setIsAnalyzing(false);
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
              <p className="text-xs font-semibold text-slate-200">Upload Image to Catalog</p>
              <p className="text-[11px] text-slate-400 mt-1">Generate alt-text, e-commerce listing, and SEO tags</p>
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

        <button
          type="button"
          disabled={isAnalyzing || !selectedImage}
          onClick={() => void handleDescribe()}
          className="btn-luxury-hover mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-sky-300" />
          <span>{isAnalyzing ? "Analyzing Asset (1 credit)..." : "Generate Description (1 credit)"}</span>
        </button>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Catalog &amp; SEO Metadata
            </span>
            {result && <span className="text-xs text-sky-300 font-mono">WCAG AA Compliant</span>}
          </div>

          <div className="mt-4 flex min-h-[380px] flex-col gap-4 rounded-xl border border-white/10 bg-[#05060b] p-4 text-xs">
            {!result ? (
              <div className="p-8 text-center text-slate-400 my-auto">
                <FileText className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="mt-3 text-sm">Upload an image to generate alt text and listings.</p>
                <p className="text-xs text-slate-400 mt-1">Instant output for e-commerce stores and content management.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 overflow-y-auto max-h-[420px] pr-1">
                {/* Alt Text */}
                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-sky-300">Accessibility Alt Text</span>
                    <button
                      type="button"
                      onClick={() => void copyText(result.altTextAccessibility, "alt")}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      {copiedKey === "alt" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{result.altTextAccessibility}</p>
                </div>

                {/* Editorial Caption */}
                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-violet-300">Editorial Caption</span>
                    <button
                      type="button"
                      onClick={() => void copyText(result.editorialCaption, "cap")}
                      className="text-xs text-slate-300 hover:text-white"
                    >
                      {copiedKey === "cap" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{result.editorialCaption}</p>
                </div>

                {/* E-Commerce Listing */}
                <div className="rounded-xl border border-white/10 bg-[#080b14] p-3.5">
                  <span className="text-xs font-semibold text-sky-300 block mb-2">E-Commerce Listing Package</span>
                  <p className="font-semibold text-slate-100 mb-1">{result.ecommerceListing.title}</p>
                  <ul className="list-disc list-inside text-slate-300 space-y-1 mb-2">
                    {result.ecommerceListing.bulletPoints.map((bp, i) => (
                      <li key={i}>{bp}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-slate-400">SEO Meta: {result.ecommerceListing.seoMetaDescription}</p>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {result.tags.map((tag, idx) => (
                    <span key={idx} className="rounded-md bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] text-slate-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-4 flex items-center justify-end border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => void copyText(JSON.stringify(result, null, 2), "all")}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            >
              <Copy className="h-4 w-4" />
              Copy Full JSON Metadata
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
