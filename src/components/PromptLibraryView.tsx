import { useState } from "react";
import { Check, Copy, Filter, Search, Wand2 } from "lucide-react";
import { PROMPT_LIBRARY_ITEMS } from "../data/promptLibraryData.ts";

interface PromptLibraryViewProps {
  onOpenTool: (toolId: string) => void;
}

export function PromptLibraryView({ onOpenTool }: PromptLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ["All", "3D Art", "Photography", "Architecture", "Logos & Brand", "Character & Anime", "Cyberpunk", "Fashion Studio"];

  const filtered = PROMPT_LIBRARY_ITEMS.filter((item) => {
    if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.prompt.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-sky-300">
            Curated Vault
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Master Prompt Library
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Copy production-grade prompts engineered for Midjourney v6, Flux.1, Stable Diffusion XL, and DALL-E 3.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search master prompts..."
              className="w-60 rounded-xl border border-white/10 bg-[#0a0d18] py-2.5 pl-9 pr-4 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0a0d18] px-3.5 py-2.5 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Library Grid */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 transition-all hover:border-sky-400/50"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-sky-300">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400">{item.engine}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400">{item.aspectRatio}</span>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">♥ {item.likes}</span>
              </div>

              <h3 className="mt-2 font-display text-lg font-bold text-white">{item.title}</h3>

              <div className="mt-3 rounded-xl border border-white/10 bg-[#05060b] p-3.5">
                <p className="text-xs leading-relaxed text-slate-200 select-all font-mono">{item.prompt}</p>
              </div>

              {item.negativePrompt && (
                <div className="mt-2.5 rounded-xl border border-white/10 bg-[#05060b] p-3">
                  <span className="text-[10px] font-semibold text-rose-300 block mb-0.5">Negative Prompt:</span>
                  <p className="font-mono text-[11px] text-rose-200/80 leading-relaxed select-all">
                    {item.negativePrompt}
                  </p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.tags.map((t, idx) => (
                  <span key={idx} className="rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => void handleCopy(item.prompt, item.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 transition-colors"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied Master Prompt</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenTool("image-generator")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white transition-colors"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Test in Studio</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
