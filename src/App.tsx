import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Menu, Wand2, X, Zap } from "lucide-react";
import type { AnalysisResult, PromptHistoryEntry } from "./types/promptify.ts";
import type { GuestSession, StudioToolId } from "./types/studio.ts";
import { fetchSessionStatus, getOrCreateGuestSessionId } from "./utils/sessionManager.ts";
import { ToastContainer, type ToastMessage } from "./components/ToastContainer.tsx";
import VideoPreIntro from "./components/VideoPreIntro.tsx";
import CinematicIntro from "./components/CinematicIntro.tsx";

const Luxury3DBackground = lazy(() => import("./components/Luxury3DBackground.tsx"));

// Views
import { HomeView } from "./components/HomeView.tsx";
import { AIToolsStudioView } from "./components/AIToolsStudioView.tsx";
import { ExploreView } from "./components/ExploreView.tsx";
import { PromptLibraryView } from "./components/PromptLibraryView.tsx";
import { PricingView } from "./components/PricingView.tsx";
import { HelpCenterView, PrivacyPolicyView, TermsOfServiceView } from "./components/LegalViews.tsx";
import { AdminDashboardView } from "./components/AdminDashboardView.tsx";

const INTRO_SESSION_KEY = "promptify_intro_played_v1";
const HISTORY_STORAGE_KEY = "promptify_history_v1";
const MAX_HISTORY_ITEMS = 24;

function loadStoredHistory(): PromptHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PromptHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [introStage, setIntroStage] = useState<"video" | "3d" | "done">(() => {
    try {
      const played = sessionStorage.getItem(INTRO_SESSION_KEY);
      return played ? "done" : "video";
    } catch {
      return "video";
    }
  });

  const [currentView, setCurrentView] = useState<string>("home");
  const [activeToolId, setActiveToolId] = useState<StudioToolId>("image-to-prompt");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [session, setSession] = useState<GuestSession>({
    sessionId: getOrCreateGuestSessionId(),
    tier: "free",
    creditsRemaining: 15,
    creditsMax: 15,
    resetAt: new Date().toISOString(),
  });

  const [historyEntries, setHistoryEntries] = useState<PromptHistoryEntry[]>(loadStoredHistory);
  const [selectedHistoryEntry, setSelectedHistoryEntry] = useState<PromptHistoryEntry | null>(null);
  const [uploadTriggerCount, setUploadTriggerCount] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Load guest session credits & tier from server on mount
  const refreshSession = useCallback(async () => {
    try {
      const status = await fetchSessionStatus();
      setSession(status);
    } catch {
      // Keep fallback session state
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  // Persist local prompt history
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyEntries));
    } catch {
      // Ignore quota errors
    }
  }, [historyEntries]);

  const handleVideoPreIntroComplete = () => {
    setIntroStage("3d");
  };

  const handleIntroComplete = () => {
    setIntroStage("done");
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "true");
    } catch {
      // Ignore
    }
  };

  const handleReplayIntro = () => {
    setIntroStage("video");
  };

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast],
  );

  const handleAnalysisComplete = useCallback(
    (payload: { fileName: string; thumbnailDataUrl: string; result: AnalysisResult }) => {
      const id = `prm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const entry: PromptHistoryEntry = {
        id,
        fileName: payload.fileName,
        thumbnailDataUrl: payload.thumbnailDataUrl,
        result: payload.result,
        saved: false,
        createdAt: new Date().toISOString(),
      };
      setHistoryEntries((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      void refreshSession();
      return id;
    },
    [refreshSession],
  );

  const handleToggleSave = useCallback((id: string) => {
    setHistoryEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, saved: !item.saved } : item)),
    );
  }, []);

  const isEntrySaved = useCallback(
    (id: string) => historyEntries.some((item) => item.id === id && item.saved),
    [historyEntries],
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      setHistoryEntries((prev) => prev.filter((item) => item.id !== id));
      notify({ type: "info", title: "Removed from history" });
    },
    [notify],
  );

  const handleClearAllHistory = useCallback(() => {
    setHistoryEntries([]);
    notify({ type: "info", title: "Prompt history cleared" });
  }, [notify]);

  const handleSelectHistoryEntry = useCallback((entry: PromptHistoryEntry) => {
    setSelectedHistoryEntry(entry);
    setCurrentView("home");
    window.setTimeout(() => {
      document.getElementById("analyzer")?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, []);

  const navigateTo = (view: string) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openTool = (toolId: string) => {
    setActiveToolId(toolId as StudioToolId);
    setCurrentView("tools");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const triggerHomeUploadFlow = () => {
    if (currentView !== "home") {
      setCurrentView("home");
    }
    window.setTimeout(() => {
      const analyzerEl = document.getElementById("analyzer");
      analyzerEl?.scrollIntoView({ behavior: "smooth" });
      setUploadTriggerCount((c) => c + 1);
    }, 80);
  };

  const navLinks = [
    { id: "home", label: "Home" },
    { id: "tools", label: "AI Tools" },
    { id: "explore", label: "Explore" },
    { id: "library", label: "Prompt Library" },
    { id: "pricing", label: "Pricing" },
    { id: "help", label: "Help" },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05060b] text-slate-100 flex flex-col justify-between">
      {/* Pre-Intro Video -> Cinematic 3D Opening Sequence Overlay */}
      <AnimatePresence mode="wait">
        {introStage === "video" && (
          <VideoPreIntro key="video-pre-intro" onComplete={handleVideoPreIntroComplete} />
        )}
        {introStage === "3d" && (
          <CinematicIntro key="cinematic-3d-intro" onComplete={handleIntroComplete} />
        )}
      </AnimatePresence>

      {/* Luxury 3D Animated Background (only active after intro finishes) */}
      {introStage === "done" && (
        <>
          <Suspense fallback={<div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[#05060b]" />}>
            <Luxury3DBackground />
          </Suspense>

          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05060b]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-3.5 sm:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo("home")}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            <div className="luxury-logo-frame relative h-8 w-8 overflow-hidden rounded-lg border border-sky-400/50 bg-[#0b0e1a] shrink-0">
              <img
                src="/assets/aistudio/image_0f94b569.png"
                alt="Promptify AI Logo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-grad-animated text-grad-brand">
              Promptify AI
            </span>
          </button>

          {/* Zone 2: Single-line Primary Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => navigateTo(link.id)}
                className={`nav-link-luxury whitespace-nowrap shrink-0 transition-colors ${
                  currentView === link.id ? "text-sky-300 font-semibold" : "text-slate-300 hover:text-white"
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Credits Counter, Replay Intro, Primary Studio CTA & Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo("pricing")}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs font-mono font-medium text-sky-200 hover:bg-sky-500/20 whitespace-nowrap shrink-0 tabular-nums"
              title="Remaining AI Credits"
            >
              <Zap className="h-3.5 w-3.5 text-sky-300 fill-sky-300" />
              <span>{session.creditsRemaining} Credits</span>
            </button>

            <button
              type="button"
              onClick={handleReplayIntro}
              className="btn-luxury-hover hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
            >
              Replay Intro
            </button>

            <button
              type="button"
              onClick={() => navigateTo("tools")}
              className="btn-luxury-hover hidden sm:inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.35)] hover:from-violet-500 hover:to-sky-500 whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Open Studio
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#070912] px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-2.5">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigateTo(link.id)}
                  className={`py-1.5 text-left text-sm font-medium ${
                    currentView === link.id ? "text-sky-300 font-semibold" : "text-slate-200 hover:text-white"
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <div className="mt-2 flex items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleReplayIntro();
                  }}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200"
                >
                  Replay Intro
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo("tools")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Open Studio
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Main Viewport Router */}
      <main className="relative z-10 flex-1">
        {currentView === "home" && (
          <HomeView
            session={session}
            isAnalyzing={isAnalyzing}
            uploadTriggerCount={uploadTriggerCount}
            historyEntries={historyEntries}
            selectedHistoryEntry={selectedHistoryEntry}
            onAnalysisComplete={handleAnalysisComplete}
            onToggleSave={handleToggleSave}
            isEntrySaved={isEntrySaved}
            onSelectHistoryEntry={handleSelectHistoryEntry}
            onDeleteEntry={handleDeleteEntry}
            onClearAllHistory={handleClearAllHistory}
            onAnalyzingStateChange={setIsAnalyzing}
            onOpenTool={openTool}
            onNavigate={navigateTo}
            onUploadClick={triggerHomeUploadFlow}
            onNotify={notify}
          />
        )}
        {currentView === "tools" && (
          <AIToolsStudioView
            initialToolId={activeToolId}
            selectedHistoryEntry={selectedHistoryEntry}
            onAnalysisComplete={handleAnalysisComplete}
            onToggleSave={handleToggleSave}
            isEntrySaved={isEntrySaved}
            onAnalyzingStateChange={setIsAnalyzing}
            onBackToHome={() => navigateTo("home")}
            onRefreshSession={() => void refreshSession()}
            onNotify={notify}
          />
        )}
        {currentView === "explore" && <ExploreView onOpenTool={openTool} />}
        {currentView === "library" && <PromptLibraryView onOpenTool={openTool} />}
        {currentView === "pricing" && <PricingView onRefreshSession={() => void refreshSession()} onNotify={notify} />}
        {currentView === "help" && <HelpCenterView />}
        {currentView === "privacy" && <PrivacyPolicyView />}
        {currentView === "terms" && <TermsOfServiceView />}
        {currentView === "admin" && <AdminDashboardView onNotify={notify} />}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#040509] py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <span className="font-display text-base font-bold tracking-tight text-grad-animated text-grad-brand">
              Promptify AI
            </span>
            <p className="mt-1 text-xs text-slate-400">
              Upload Any Image. Discover Its Perfect Prompt · Guest-First AI Creative Studio
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <button type="button" onClick={() => navigateTo("home")} className="nav-link-luxury">Home</button>
            <button type="button" onClick={() => navigateTo("tools")} className="nav-link-luxury">AI Tools</button>
            <button type="button" onClick={() => navigateTo("explore")} className="nav-link-luxury">Explore</button>
            <button type="button" onClick={() => navigateTo("pricing")} className="nav-link-luxury">Pricing</button>
            <button type="button" onClick={() => navigateTo("help")} className="nav-link-luxury">Help Center</button>
            <button type="button" onClick={() => navigateTo("privacy")} className="nav-link-luxury">Privacy</button>
            <button type="button" onClick={() => navigateTo("terms")} className="nav-link-luxury">Terms</button>
            <button type="button" onClick={() => navigateTo("admin")} className="text-sky-400 hover:text-sky-300 font-mono">Admin</button>
          </nav>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      )}
    </div>
  );
}
