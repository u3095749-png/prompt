import { useState } from "react";
import { Check, Key, Shield, Sparkles, Zap } from "lucide-react";
import { instantCheckout, redeemLicenseKey } from "../utils/sessionManager.ts";

interface PricingViewProps {
  onRefreshSession: () => void;
  onNotify: (toast: { type: "success" | "error" | "info"; title: string; description?: string }) => void;
}

export function PricingView({ onRefreshSession, onNotify }: PricingViewProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [licenseInput, setLicenseInput] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim()) return;

    setIsRedeeming(true);
    try {
      const data = await redeemLicenseKey(licenseInput.trim());
      onRefreshSession();
      onNotify({ type: "success", title: "Entitlement Restored", description: data.message });
      setLicenseInput("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Redemption failed.";
      onNotify({ type: "error", title: "Invalid License Key", description: msg });
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleInstantUpgrade = async (plan: "pro" | "ultra") => {
    setIsCheckingOut(true);
    try {
      const data = await instantCheckout(plan, billingCycle);
      onRefreshSession();
      onNotify({
        type: "success",
        title: "Payment Verified",
        description: `License Key: ${data.licenseKey} applied successfully.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Checkout failed.";
      onNotify({ type: "error", title: "Checkout Error", description: msg });
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
      {/* Header */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
          Transparent Freemium Pricing
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Unlock Unlimited AI Creativity
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300">
          No mandatory login or signup required. Try all 10 tools immediately with free daily credits, or upgrade for high-resolution generations and priority queue processing.
        </p>

        {/* Billing Toggle */}
        <div className="mt-8 inline-flex items-center rounded-xl border border-white/10 bg-[#0a0d18] p-1">
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              billingCycle === "monthly"
                ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("annual")}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              billingCycle === "annual"
                ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Annual Billing (Save 35%)
          </button>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="mt-12 grid gap-8 lg:grid-cols-3">
        {/* Free Tier */}
        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#0a0d18]/90 p-8">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Guest Free</h3>
              <span className="rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-medium text-slate-300">
                Active
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-400">For casual creators and instant prompt testing.</p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-white">$0</span>
              <span className="text-xs text-slate-400">/ forever free</span>
            </div>

            <ul className="mt-8 space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>15 daily AI credits (resets every 24h)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Access to all 10 public AI tools</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Standard image rendering quality</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Local browser session storage</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10">
            <button
              type="button"
              disabled
              className="w-full rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-semibold text-slate-400 cursor-default"
            >
              Current Guest Access
            </button>
          </div>
        </div>

        {/* Creator Pro */}
        <div className="relative flex flex-col justify-between rounded-3xl border border-sky-400/50 bg-[#0b0e1b] p-8 shadow-[0_0_50px_rgba(56,189,248,0.15)]">
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
            Most Popular
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Creator Pro</h3>
              <Sparkles className="h-5 w-5 text-sky-300" />
            </div>
            <p className="mt-2 text-sm text-slate-300">For professional prompt engineers and creators.</p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-white">
                {billingCycle === "monthly" ? "$19" : "$12"}
              </span>
              <span className="text-xs text-slate-400">/ month</span>
            </div>

            <ul className="mt-8 space-y-3 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>250 high-speed AI credits / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>High-resolution 4K image generation</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Faster server processing queue</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Advanced prompt enhancement engine</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Device license key (no account required)</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10">
            <button
              type="button"
              disabled={isCheckingOut}
              onClick={() => void handleInstantUpgrade("pro")}
              className="btn-luxury-hover w-full rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 py-3.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:to-sky-500"
            >
              {isCheckingOut ? "Processing Payment..." : "Upgrade to Creator Pro"}
            </button>
          </div>
        </div>

        {/* Studio Ultra */}
        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#0a0d18]/90 p-8">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Studio Ultra</h3>
              <Zap className="h-5 w-5 text-violet-400" />
            </div>
            <p className="mt-2 text-sm text-slate-400">For agencies, studios, and heavy power users.</p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-white">
                {billingCycle === "monthly" ? "$49" : "$32"}
              </span>
              <span className="text-xs text-slate-400">/ month</span>
            </div>

            <ul className="mt-8 space-y-3 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-violet-400 shrink-0" />
                <span>1,000 priority AI credits / month</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-violet-400 shrink-0" />
                <span>Instant dedicated GPU generation queue</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-violet-400 shrink-0" />
                <span>Commercial license rights included</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-violet-400 shrink-0" />
                <span>Priority 24/7 technical support</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10">
            <button
              type="button"
              disabled={isCheckingOut}
              onClick={() => void handleInstantUpgrade("ultra")}
              className="btn-luxury-hover w-full rounded-xl border border-white/15 bg-white/5 py-3.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-sky-400/50"
            >
              {isCheckingOut ? "Processing Payment..." : "Get Studio Ultra"}
            </button>
          </div>
        </div>
      </div>

      {/* License Key Restoration Card */}
      <div className="mt-16 mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Key className="h-6 w-6 text-sky-400" />
          <div>
            <h3 className="font-display text-lg font-bold text-white">Restore Premium Entitlement</h3>
            <p className="text-xs text-slate-400">Already purchased? Enter your license key to activate on this device instantly.</p>
          </div>
        </div>

        <form onSubmit={handleRedeem} className="mt-5 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={licenseInput}
            onChange={(e) => setLicenseInput(e.target.value)}
            placeholder="e.g. PRO-STUDIO-2026 or ULTRA-UNLIMITED"
            className="flex-1 rounded-xl border border-white/10 bg-[#05060b] px-4 py-3 text-xs uppercase tracking-wider text-slate-100 placeholder:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 font-mono"
          />
          <button
            type="submit"
            disabled={isRedeeming || !licenseInput.trim()}
            className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-6 py-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/30 transition-colors disabled:opacity-50 shrink-0"
          >
            {isRedeeming ? "Verifying..." : "Activate Key"}
          </button>
        </form>

        <p className="mt-3 text-[11px] text-slate-500 text-center">
          Test keys available: <code className="text-sky-300 font-mono">PRO-STUDIO-2026</code> or <code className="text-violet-300 font-mono">ULTRA-UNLIMITED</code>
        </p>
      </div>
    </div>
  );
}
