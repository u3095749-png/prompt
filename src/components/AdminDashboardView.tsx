import { useEffect, useState } from "react";
import { Lock, RefreshCw, Trash2 } from "lucide-react";
import type { AdminStats } from "../types/studio.ts";

interface AdminDashboardViewProps {
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function AdminDashboardView({ onNotify }: AdminDashboardViewProps) {
  const [passcode, setPasscode] = useState("");
  const [requiresBootstrap, setRequiresBootstrap] = useState<boolean | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [newKeyPlan, setNewKeyPlan] = useState<"Creator Pro" | "Studio Ultra">("Creator Pro");
  const [newKeyCredits, setNewKeyCredits] = useState(250);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/admin/status");
        if (res.ok) {
          const data = (await res.json()) as { requiresBootstrap?: boolean };
          setRequiresBootstrap(Boolean(data.requiresBootstrap));
        } else {
          setRequiresBootstrap(false);
        }
      } catch {
        setRequiresBootstrap(false);
      }
    })();
  }, []);

  const fetchStats = async (token: string) => {
    try {
      const res = await fetch("/api/admin/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as AdminStats;
        setStats(data);
      }
    } catch {
      // Ignore transient telemetry error
    }
  };

  const handleLoginOrBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passcode.trim();
    if (!trimmed) return;

    setIsLoading(true);
    try {
      const endpoint = requiresBootstrap ? "/api/admin/bootstrap" : "/api/admin/auth";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Authentication failed");
      }

      setAdminToken(data.token);
      setRequiresBootstrap(false);
      setPasscode("");
      void fetchStats(data.token);
      onNotify({
        type: "success",
        title: requiresBootstrap ? "Admin Passcode Configured" : "Admin Authenticated",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid passcode.";
      onNotify({ type: "error", title: "Authentication Error", description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateLicense = async () => {
    if (!adminToken) return;
    try {
      const res = await fetch("/api/admin/create-license", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ plan: newKeyPlan, credits: newKeyCredits }),
      });
      if (res.ok) {
        onNotify({ type: "success", title: "License Key Created" });
        void fetchStats(adminToken);
      } else {
        const data = (await res.json()) as { error?: string };
        onNotify({ type: "error", title: "Failed to create license", description: data.error });
      }
    } catch {
      onNotify({ type: "error", title: "Failed to create license" });
    }
  };

  const handleClearLogs = async () => {
    if (!adminToken) return;
    try {
      const res = await fetch("/api/admin/clear-logs", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        onNotify({ type: "success", title: "Error logs cleared" });
        void fetchStats(adminToken);
      }
    } catch {
      // Ignore
    }
  };

  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-5 py-24">
        <div className="rounded-3xl border border-white/10 bg-[#0a0d18]/95 p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-400/30 text-sky-400">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">Admin Infrastructure</h1>
              <p className="text-xs text-slate-400">
                {requiresBootstrap ? "First-Time Passcode Setup" : "Secure Analytics & Controls"}
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginOrBootstrap} className="flex flex-col gap-4">
            <div>
              <label htmlFor="admin-passcode-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                {requiresBootstrap ? "Create Admin Passcode (min 8 chars)" : "Admin Passcode"}
              </label>
              <input
                id="admin-passcode-input"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={requiresBootstrap ? "Choose a strong passcode..." : "Enter passcode..."}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#05060b] px-4 py-3 text-xs text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || requiresBootstrap === null}
              className="btn-luxury-hover w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-xs font-semibold text-white shadow-md hover:from-violet-500 hover:to-sky-500 disabled:opacity-50"
            >
              {isLoading
                ? "Verifying..."
                : requiresBootstrap
                  ? "Initialize Admin Console"
                  : "Access Admin Console"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-slate-500">
            {requiresBootstrap
              ? "No ADMIN_PASSCODE secret detected. Claim owner access by setting a passcode above."
              : "Protected by server-side ADMIN_PASSCODE verification."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">Secure Dashboard</p>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">AI Studio Telemetry &amp; Analytics</h1>
        </div>

        <button
          type="button"
          onClick={() => void fetchStats(adminToken)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 text-sky-300" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {!stats ? (
        <div className="py-20 text-center text-slate-400">Loading telemetry stats...</div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* KPI Cards */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5">
              <span className="text-xs text-slate-400 block font-medium">Total Studio Requests</span>
              <span className="mt-2 font-display text-3xl font-bold text-white tabular-nums">{stats.totalRequests}</span>
              <span className="mt-1 text-[11px] text-emerald-400 block">Live session telemetry</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5">
              <span className="text-xs text-slate-400 block font-medium">Active Guest Sessions</span>
              <span className="mt-2 font-display text-3xl font-bold text-sky-300 tabular-nums">{stats.activeSessions}</span>
              <span className="mt-1 text-[11px] text-slate-400 block">Anonymous browser nodes</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5">
              <span className="text-xs text-slate-400 block font-medium">Credits Burned Today</span>
              <span className="mt-2 font-display text-3xl font-bold text-violet-300 tabular-nums">{stats.creditsBurnedToday}</span>
              <span className="mt-1 text-[11px] text-slate-400 block">Across 10 AI tools</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5">
              <span className="text-xs text-slate-400 block font-medium">Estimated Token Usage</span>
              <span className="mt-2 font-display text-3xl font-bold text-white tabular-nums">{stats.totalTokensEst.toLocaleString()}</span>
              <span className="mt-1 text-[11px] text-slate-400 block">Server-side Gemini interactions</span>
            </div>
          </div>

          {/* Tool Breakdown & License Generation */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-4">Tool Performance &amp; Usage</h2>
              <div className="space-y-3">
                {Object.keys(stats.toolBreakdown).length === 0 ? (
                  <p className="text-xs text-slate-400">No tool requests recorded yet in this session.</p>
                ) : (
                  Object.entries(stats.toolBreakdown).map(([tool, count]) => (
                    <div key={tool} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#05060b] p-3 text-xs">
                      <span className="font-mono text-slate-200 capitalize">{tool}</span>
                      <span className="font-bold text-sky-300 tabular-nums">{count} calls</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-white mb-4">Issue Custom License Key</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Plan Tier</label>
                    <select
                      value={newKeyPlan}
                      onChange={(e) => setNewKeyPlan(e.target.value as "Creator Pro" | "Studio Ultra")}
                      className="w-full rounded-xl border border-white/10 bg-[#05060b] p-2.5 text-xs text-slate-200"
                    >
                      <option value="Creator Pro">Creator Pro (250 credits)</option>
                      <option value="Studio Ultra">Studio Ultra (1000 credits)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Credits Allocation</label>
                    <input
                      type="number"
                      value={newKeyCredits}
                      onChange={(e) => setNewKeyCredits(Number(e.target.value) || 250)}
                      className="w-full rounded-xl border border-white/10 bg-[#05060b] p-2.5 text-xs text-slate-200 font-mono"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleCreateLicense()}
                className="mt-6 rounded-xl border border-sky-400/40 bg-sky-500/20 py-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/35 transition-colors"
              >
                Generate &amp; Register Key
              </button>
            </div>
          </div>

          {/* Recent Errors Log */}
          <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white">Error Logs &amp; Exception Tracking</h2>
              {stats.recentErrors.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearLogs()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear Logs</span>
                </button>
              )}
            </div>

            {stats.recentErrors.length === 0 ? (
              <p className="text-xs text-slate-400">Zero error events recorded. All backend services nominal.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {stats.recentErrors.map((err, idx) => (
                  <div key={idx} className="flex items-start justify-between rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs">
                    <div>
                      <span className="font-semibold text-rose-300 font-mono">{err.tool}</span>
                      <p className="text-slate-200 mt-0.5 font-mono">{err.error}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                      {new Date(err.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
