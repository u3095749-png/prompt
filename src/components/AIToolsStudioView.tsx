import { useEffect, useState } from "react";
import { ArrowLeft, Wand2 } from "lucide-react";
import type { AnalysisResult, PromptHistoryEntry } from "../types/promptify.ts";
import type { StudioToolId } from "../types/studio.ts";
import { STUDIO_TOOLS } from "../data/studioTools.ts";
import { UploadAndResultsWorkspace } from "./UploadAndResultsWorkspace.tsx";
import { ImageGeneratorWorkspace } from "./tools/ImageGeneratorWorkspace.tsx";
import { PromptEnhancerWorkspace } from "./tools/PromptEnhancerWorkspace.tsx";
import { ImageEnhancerWorkspace } from "./tools/ImageEnhancerWorkspace.tsx";
import { BackgroundRemoverWorkspace } from "./tools/BackgroundRemoverWorkspace.tsx";
import { ImageRestylerWorkspace } from "./tools/ImageRestylerWorkspace.tsx";
import { LogoMakerWorkspace } from "./tools/LogoMakerWorkspace.tsx";
import { SocialMakerWorkspace } from "./tools/SocialMakerWorkspace.tsx";
import { PhotoDescriptionWorkspace } from "./tools/PhotoDescriptionWorkspace.tsx";
import { CreativeAssistantWorkspace } from "./tools/CreativeAssistantWorkspace.tsx";

interface AIToolsStudioViewProps {
  initialToolId?: StudioToolId;
  selectedHistoryEntry: PromptHistoryEntry | null;
  onAnalysisComplete: (payload: {
    fileName: string;
    thumbnailDataUrl: string;
    result: AnalysisResult;
  }) => string;
  onToggleSave: (id: string) => void;
  isEntrySaved: (id: string) => boolean;
  onAnalyzingStateChange: (analyzing: boolean) => void;
  onBackToHome: () => void;
  onRefreshSession: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function AIToolsStudioView({
  initialToolId = "image-to-prompt",
  selectedHistoryEntry,
  onAnalysisComplete,
  onToggleSave,
  isEntrySaved,
  onAnalyzingStateChange,
  onBackToHome,
  onRefreshSession,
  onNotify,
}: AIToolsStudioViewProps) {
  const [activeToolId, setActiveToolId] = useState<StudioToolId>(initialToolId);

  useEffect(() => {
    setActiveToolId(initialToolId);
  }, [initialToolId]);

  const currentTool = STUDIO_TOOLS.find((t) => t.id === activeToolId) || STUDIO_TOOLS[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {/* Top Header & Back Navigation */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Dashboard</span>
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs text-sky-300">
              <span className="font-semibold">{currentTool.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{currentTool.creditsCost} credit(s) per run</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-grad-animated text-grad-platinum sm:text-3xl">
              {currentTool.title}
            </h1>
          </div>
        </div>

        {/* Tool Selector Dropdown */}
        <div className="flex items-center gap-3">
          <label htmlFor="studio-tool-select" className="text-xs text-slate-400 whitespace-nowrap">
            Select Tool:
          </label>
          <select
            id="studio-tool-select"
            value={activeToolId}
            onChange={(e) => setActiveToolId(e.target.value as StudioToolId)}
            className="rounded-xl border border-white/15 bg-[#0b0e19] px-3.5 py-2.5 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {STUDIO_TOOLS.map((tool) => (
              <option key={tool.id} value={tool.id}>
                {tool.title} ({tool.creditsCost} cr)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tool Subtitle Banner */}
      <div className="mb-8 rounded-2xl border border-white/10 bg-[#0a0d18]/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-200">{currentTool.tagline}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            {currentTool.features.map((feat, idx) => (
              <span key={idx} className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {feat}
              </span>
            ))}
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-xs font-semibold text-violet-200 shrink-0">
          <Wand2 className="h-4 w-4 text-sky-300" />
          <span>Guest Mode Active</span>
        </div>
      </div>

      {/* Dynamic Tool Workspace Renderer */}
      <div className="relative">
        {activeToolId === "image-to-prompt" && (
          <UploadAndResultsWorkspace
            externalTriggerCount={0}
            selectedHistoryEntry={selectedHistoryEntry}
            onAnalysisComplete={onAnalysisComplete}
            onToggleSave={onToggleSave}
            isEntrySaved={isEntrySaved}
            onAnalyzingStateChange={onAnalyzingStateChange}
            onNotify={onNotify}
          />
        )}

        {activeToolId === "image-generator" && (
          <ImageGeneratorWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "prompt-enhancer" && (
          <PromptEnhancerWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "image-enhancer" && (
          <ImageEnhancerWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "background-remover" && (
          <BackgroundRemoverWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "image-restyler" && (
          <ImageRestylerWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "logo-maker" && (
          <LogoMakerWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "social-maker" && (
          <SocialMakerWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "photo-description" && (
          <PhotoDescriptionWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}

        {activeToolId === "creative-assistant" && (
          <CreativeAssistantWorkspace onSuccess={onRefreshSession} onNotify={onNotify} />
        )}
      </div>
    </div>
  );
}
