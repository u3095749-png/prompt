import { lazy, Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, Upload, Wand2, Zap } from "lucide-react";
import type { AnalysisResult, PromptHistoryEntry } from "../types/promptify.ts";
import type { GuestSession, StudioToolId } from "../types/studio.ts";
import { STUDIO_TOOLS } from "../data/studioTools.ts";
import { UploadAndResultsWorkspace } from "./UploadAndResultsWorkspace.tsx";
import { HistoryAndSavedSection } from "./HistoryAndSavedSection.tsx";

const Luxury3DBackground = lazy(() => import("./Luxury3DBackground.tsx"));

const HERO_BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=2000&q=85",
];
import { CapabilitiesSection, HowItWorksSection } from "./MarketingSections.tsx";

const HolographicSphereScene = lazy(() => import("./HolographicSphereScene.tsx"));

interface HomeViewProps {
  session: GuestSession;
  isAnalyzing: boolean;
  uploadTriggerCount: number;
  historyEntries: PromptHistoryEntry[];
  selectedHistoryEntry: PromptHistoryEntry | null;
  onAnalysisComplete: (payload: {
    fileName: string;
    thumbnailDataUrl: string;
    result: AnalysisResult;
  }) => string;
  onToggleSave: (id: string) => void;
  isEntrySaved: (id: string) => boolean;
  onSelectHistoryEntry: (entry: PromptHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAllHistory: () => void;
  onAnalyzingStateChange: (analyzing: boolean) => void;
  onOpenTool: (toolId: StudioToolId) => void;
  onNavigate: (view: string) => void;
  onUploadClick: () => void;
  onNotify: (toast: {
    type: "success" | "error" | "info";
    title: string;
    description?: string;
  }) => void;
}

export function HomeView({
  session,
  isAnalyzing,
  uploadTriggerCount,
  historyEntries,
  selectedHistoryEntry,
  onAnalysisComplete,
  onToggleSave,
  isEntrySaved,
  onSelectHistoryEntry,
  onDeleteEntry,
  onClearAllHistory,
  onAnalyzingStateChange,
  onOpenTool,
  onNavigate,
  onUploadClick,
  onNotify,
}: HomeViewProps) {
  const [activeHeroImage, setActiveHeroImage] = useState(0);
  const [typedHeading, setTypedHeading] = useState("");
  const heroHeading = "Upload Any Image. Discover Its Perfect Prompt.";

  useEffect(() => {
    const imageTimer = window.setInterval(() => {
      setActiveHeroImage((current) => (current + 1) % HERO_BACKGROUND_IMAGES.length);
    }, 3000);
    return () => window.clearInterval(imageTimer);
  }, []);

  useEffect(() => {
    let character = 0;
    const typingTimer = window.setInterval(() => {
      character += 1;
      setTypedHeading(heroHeading.slice(0, character));
      if (character >= heroHeading.length) window.clearInterval(typingTimer);
    }, 58);
    return () => window.clearInterval(typingTimer);
  }, []);

  return (
    <div className="relative">
      {/* Hero Section preserving original 3D Holographic Sphere & Framer Motion animations */}
      <section className="relative isolate mx-auto max-w-7xl overflow-hidden px-5 pb-12 pt-8 sm:px-8 lg:pb-16 lg:pt-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {HERO_BACKGROUND_IMAGES.map((image, index) => (
            <div
              key={image}
              className={`absolute inset-0 bg-cover bg-center transition-opacity duration-[1200ms] ease-in-out ${activeHeroImage === index ? "opacity-100" : "opacity-0"}`}
              style={{ backgroundImage: `url("${image}")`, transform: "scale(1.035)" }}
            />
          ))}
          <div className="absolute inset-0 bg-[#05060b]/75" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#05060b]/90 via-[#05060b]/55 to-[#05060b]/65" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#05060b]/15 via-transparent to-[#05060b]/80" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
          <Suspense fallback={null}>
            <Luxury3DBackground />
          </Suspense>
        </div>
        <div className="relative z-20 grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Signature Typography & Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <h1
              className="font-display font-bold tracking-tight text-balance"
              style={{
                fontSize: "clamp(2.5rem, 4.6vw, 4.35rem)",
                lineHeight: 1.04,
              }}
            >
              <span aria-label={heroHeading}>
                <span className="text-grad-animated text-grad-platinum">{typedHeading.slice(0, 18)}</span>
                <span className="text-grad-animated text-grad-brand">{typedHeading.slice(18)}</span>
                <span aria-hidden="true" className="ml-1 inline-block h-[0.8em] w-[2px] translate-y-[0.08em] animate-pulse bg-sky-300" />
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Turn portraits, 3D renders, products, anime, and architecture into production-ready natural language prompts and structured 15-field JSON — or launch all 10 AI Creative Studio tools instantly with no login required.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onUploadClick}
                className="btn-luxury-hover inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_rgba(124,58,237,0.45)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Upload className="h-4 w-4" />
                Upload &amp; Analyze Image
              </button>

              <button
                type="button"
                onClick={() => onNavigate("tools")}
                className="btn-luxury-hover inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-medium text-slate-200 hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
              >
                <Wand2 className="h-4 w-4 text-sky-300" />
                Explore All 10 Tools
              </button>

              <a
                href="#history"
                className="btn-luxury-hover inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm font-medium text-slate-300 hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-4 w-4 text-sky-300" />
                Saved Prompts
              </a>
            </div>

            {/* Clean inline compatibility & guest credits strip */}
            <div className="mt-8 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-slate-400">
              <span className="font-medium text-grad-animated text-grad-accent">
                Formatted for:
              </span>
              <span>Universal</span>
              <span aria-hidden="true">·</span>
              <span>Midjourney</span>
              <span aria-hidden="true">·</span>
              <span>Flux</span>
              <span aria-hidden="true">·</span>
              <span>Stable Diffusion</span>
              <span aria-hidden="true">·</span>
              <span>DALL-E</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-sky-300 tabular-nums">
                <Zap className="h-3 w-3 text-sky-300 fill-sky-300" />
                {session.creditsRemaining}/{session.creditsMax} Guest Credits
              </span>
            </div>
          </motion.div>

          {/* Right Column: Interactive 3D Holographic AI Sphere */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative h-[360px] w-full sm:h-[430px] lg:h-[470px]">
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center rounded-3xl border border-white/10 bg-[#080b14]">
                    <div className="h-24 w-24 animate-pulse rounded-full bg-gradient-to-tr from-violet-600/35 to-sky-500/35 blur-md" />
                  </div>
                }
              >
                <HolographicSphereScene isAnalyzing={isAnalyzing} />
              </Suspense>
            </div>
          </motion.div>
        </div>
      </div>
      </section>

      {/* Primary Interactive Image-to-Prompt Workspace */}
      <UploadAndResultsWorkspace
        externalTriggerCount={uploadTriggerCount}
        selectedHistoryEntry={selectedHistoryEntry}
        onAnalysisComplete={onAnalysisComplete}
        onToggleSave={onToggleSave}
        isEntrySaved={isEntrySaved}
        onAnalyzingStateChange={onAnalyzingStateChange}
        onNotify={onNotify}
      />

      {/* 10 AI Creative Studio Tools Grid Showcase */}
      <section className="mx-auto max-w-7xl border-t border-white/10 px-5 py-16 sm:px-8 lg:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-grad-animated text-grad-cosmos">
              AI Creative Studio Suite
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl text-grad-animated text-grad-platinum">
              10 Advanced AI Tools Ready to Use
            </h2>
            <p className="mt-3 text-sm text-slate-300">
              Select any studio tool below to generate images, remove backgrounds, design logos, enhance prompts, or collaborate with the AI Creative Director — no signup required.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              Plan: <strong className="text-sky-300 capitalize">{session.planName || session.tier}</strong> ({session.creditsRemaining} cr)
            </span>
            <button
              type="button"
              onClick={() => onNavigate("pricing")}
              className="btn-luxury-hover rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap"
            >
              Upgrade / Restore Key
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_TOOLS.map((tool) => (
            <div
              key={tool.id}
              onClick={() => onOpenTool(tool.id)}
              className="group cursor-pointer flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 transition-all hover:border-sky-400/50 hover:bg-[#0d1222]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-sky-300 uppercase tracking-wide">{tool.category}</span>
                  <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[10px] font-mono text-slate-300 tabular-nums">
                    {tool.creditsCost} credit{tool.creditsCost > 1 ? "s" : ""}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-white group-hover:text-sky-200 transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {tool.subtitle}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold text-sky-300">
                <span>Launch Studio Tool</span>
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Local Prompt History & Saved Library */}
      <HistoryAndSavedSection
        entries={historyEntries}
        onSelectEntry={onSelectHistoryEntry}
        onToggleSave={onToggleSave}
        onDeleteEntry={onDeleteEntry}
        onClearAll={onClearAllHistory}
        onUploadClick={onUploadClick}
        onNotify={onNotify}
      />

      {/* Capabilities Bento & Workflow */}
      <CapabilitiesSection />
      <HowItWorksSection onUploadClick={onUploadClick} />
    </div>
  );
}
