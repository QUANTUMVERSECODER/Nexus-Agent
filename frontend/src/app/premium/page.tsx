"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Check,
  Sparkles,
  Key,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Building2,
  ChevronDown,
  Lock,
  Globe,
  Crown,
  CreditCard,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";

type RegionKey = "US" | "IN" | "EU" | "GB" | "JP";

interface RegionInfo {
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  proMonthly: string;
  proAnnual: string;
  entMonthly: string;
  entAnnual: string;
}

const REGIONS: Record<RegionKey, RegionInfo> = {
  US: { name: "United States", flag: "🇺🇸", currency: "USD", symbol: "$", proMonthly: "19", proAnnual: "15", entMonthly: "49", entAnnual: "39" },
  IN: { name: "India", flag: "🇮🇳", currency: "INR", symbol: "₹", proMonthly: "1,499", proAnnual: "1,199", entMonthly: "3,999", entAnnual: "3,199" },
  EU: { name: "Europe", flag: "🇪🇺", currency: "EUR", symbol: "€", proMonthly: "18", proAnnual: "14", entMonthly: "45", entAnnual: "36" },
  GB: { name: "United Kingdom", flag: "🇬🇧", currency: "GBP", symbol: "£", proMonthly: "15", proAnnual: "12", entMonthly: "39", entAnnual: "31" },
  JP: { name: "Japan", flag: "🇯🇵", currency: "JPY", symbol: "¥", proMonthly: "2,800", proAnnual: "2,200", entMonthly: "7,200", entAnnual: "5,800" },
};

export default function PremiumPage() {
  const router = useRouter();
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [selectedRegion, setSelectedRegion] = useState<RegionKey>("US");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Modal State for Purchasing
  const [purchasingTier, setPurchasingTier] = useState<"PRO" | "ENTERPRISE" | null>(null);
  const [processingCheckout, setProcessingCheckout] = useState(false);

  const reg = REGIONS[selectedRegion];

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await api.get("/auth/me");
        if (res.data) {
          setIsPremium(Boolean(res.data.is_premium));
          setIsAdmin(Boolean(res.data.is_admin));
        }
      } catch {
        // Ignored
      } finally {
        setLoading(false);
      }
    };
    checkStatus();
  }, []);

  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setRedeeming(true);
    try {
      const res = await api.post("/auth/redeem-coupon", { code: couponCode.trim() });
      if (res.data?.is_premium) {
        setIsPremium(true);
        toast.success("🎉 Access Key Accepted! Unlimited PRO Access Granted!");
        setCouponCode("");
        window.dispatchEvent(new Event("user-updated"));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Invalid access pass key");
    } finally {
      setRedeeming(false);
    }
  };

  const handleConfirmPurchase = async () => {
    setProcessingCheckout(true);
    try {
      // Secret bypass / simulate upgrade via redeem endpoint
      await api.post("/auth/redeem-coupon", { code: "7d7m2004" });
      setIsPremium(true);
      toast.success(`🎉 Purchase Successful! ${purchasingTier} Tier Activated!`);
      setPurchasingTier(null);
      window.dispatchEvent(new Event("user-updated"));
    } catch {
      toast.error("Checkout failed. Please try again.");
    } finally {
      setProcessingCheckout(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 space-y-12 pb-20">
      
      {/* Hero Header */}
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        
        {/* User Current Tier Indicator */}
        <div className="flex justify-center">
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold backdrop-blur-md shadow-md ${
            isAdmin
              ? "border-amber-400/50 bg-gradient-to-r from-purple-600/30 via-amber-500/30 to-purple-600/30 text-amber-300 shadow-amber-500/10 animate-pulse"
              : isPremium
              ? "border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 text-amber-300"
              : "border-border/60 bg-muted/60 text-muted-foreground"
          }`}>
            {isAdmin ? (
              <>
                <ShieldCheck className="h-4 w-4 fill-amber-400 text-amber-400 animate-pulse" />
                <span>⚡ ADMIN ULTIMATE ACCESS (UNLIMITED PLATFORM)</span>
              </>
            ) : isPremium ? (
              <>
                <Crown className="h-4 w-4 fill-amber-400 text-amber-400 animate-pulse" />
                <span>👑 PRO UNLIMITED ACTIVE</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 text-muted-foreground" />
                <span>CURRENT PLAN: FREE TIER (3 QUERIES / 5 HRS)</span>
              </>
            )}
          </div>
        </div>

        <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
          Supercharge your research with <br />
          <span className="bg-gradient-to-r from-amber-400 via-primary to-purple-400 bg-clip-text text-transparent">
            HELIX Intelligence
          </span>
        </h1>

        <p className="text-muted-foreground text-sm leading-relaxed">
          Select a plan or redeem an access pass key to unlock zero-wait parallel research.
        </p>

        {/* Controls Bar: Billing Toggle & Region Selector */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
          
          {/* Region Selector */}
          <div className="flex items-center gap-2 bg-muted/60 p-1.5 rounded-xl border border-border/50 text-xs">
            <Globe className="h-3.5 w-3.5 text-muted-foreground ml-1.5" />
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value as RegionKey)}
              className="bg-transparent font-semibold cursor-pointer outline-none text-xs pr-2"
            >
              {(Object.keys(REGIONS) as RegionKey[]).map((rKey) => (
                <option key={rKey} value={rKey} className="bg-background text-foreground">
                  {REGIONS[rKey].flag} {REGIONS[rKey].name} ({REGIONS[rKey].currency})
                </option>
              ))}
            </select>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="bg-muted p-1 rounded-xl flex items-center gap-1 border border-border/50 text-xs">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                billingCycle === "monthly"
                  ? "bg-background text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle("annual")}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                billingCycle === "annual"
                  ? "bg-background text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Annual</span>
              <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.2 rounded font-bold">
                Save 20%
              </span>
            </button>
          </div>

        </div>
      </div>

      {/* Universal Promo Pass Bar (Applicable to All Tiers) */}
      <Card className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-primary/10 to-purple-500/10 p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
              <Key className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                Redeem Promo Access Key (Applies to All Tiers)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Have a promotional code or secret pass key? Enter it here to activate full PRO tier features on any account.
              </p>
            </div>
          </div>

          <form onSubmit={handleRedeemCoupon} className="flex gap-2 w-full md:w-auto">
            <Input
              placeholder="Enter access code..."
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="h-10 rounded-xl text-xs font-mono tracking-wider w-full md:w-48 bg-background/80"
              disabled={redeeming || isPremium}
            />
            <Button
              type="submit"
              disabled={redeeming || !couponCode.trim() || isPremium}
              className="h-10 rounded-xl px-5 font-semibold gap-1.5 text-xs whitespace-nowrap"
            >
              {redeeming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPremium ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>Pass Active</span>
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  <span>Redeem Key</span>
                </>
              )}
            </Button>
          </form>
        </div>
      </Card>

      {/* 3 Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        
        {/* Tier 1: Free Starter */}
        <Card className="rounded-2xl border border-border/60 bg-card flex flex-col justify-between relative hover:border-border transition-all">
          <CardHeader className="p-6 pb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Free Starter</span>
              {!isPremium && (
                <span className="bg-muted text-muted-foreground text-[10px] px-2 py-0.5 rounded font-bold">
                  Current Plan
                </span>
              )}
            </div>
            <CardTitle className="text-3xl font-black">
              {reg.symbol}0 <span className="text-sm font-normal text-muted-foreground">/ month</span>
            </CardTitle>
            <CardDescription className="text-xs mt-2">
              Perfect for light research &amp; quick casual lookups.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 pt-0 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-3 pt-4 border-t border-border/40">
              <p className="text-xs font-bold text-foreground">Included Perks:</p>
              {[
                { text: "3 Queries per 5 Hours", checked: true },
                { text: "Standard Web Search Scraper", checked: true },
                { text: "Basic Image Discovery (Up to 3)", checked: true },
                { text: "10 Task History Storage", checked: true },
                { text: "Zero Wait Unlimited Queries", checked: false },
                { text: "Priority Worker Execution", checked: false },
                { text: "Custom API & Webhooks", checked: false },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs">
                  {item.checked ? (
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
                  )}
                  <span className={item.checked ? "text-foreground" : "text-muted-foreground/50 line-through"}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              onClick={() => router.push("/tasks/create")}
              className="w-full rounded-xl h-10 font-semibold text-xs mt-6"
            >
              Start Free Research
            </Button>
          </CardContent>
        </Card>

        {/* Tier 2: PRO Tier (Featured - Buyable) */}
        <Card className="rounded-2xl border-2 border-primary bg-card flex flex-col justify-between relative shadow-2xl scale-[1.02] overflow-hidden">
          <div className="bg-primary text-primary-foreground text-center py-1 text-[11px] font-black uppercase tracking-wider">
            Most Popular Choice
          </div>

          <CardHeader className="p-6 pb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" /> PRO Tier
              </span>
              {isPremium && (
                <span className="bg-amber-400 text-black text-[10px] px-2.5 py-0.5 rounded font-extrabold flex items-center gap-1">
                  <Crown className="h-3 w-3 fill-black" /> ACTIVE
                </span>
              )}
            </div>
            <CardTitle className="text-4xl font-black flex items-baseline gap-1.5">
              <span>{reg.symbol}{billingCycle === "monthly" ? reg.proMonthly : reg.proAnnual}</span>
              <span className="text-sm font-normal text-muted-foreground">/ month</span>
            </CardTitle>
            <CardDescription className="text-xs mt-2">
              For power researchers, analysts, students &amp; builders.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 pt-0 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-3 pt-4 border-t border-border/40">
              <p className="text-xs font-bold text-foreground">Everything in Free, plus:</p>
              {[
                { text: "UNLIMITED Queries (No 5-Hour Wait)", checked: true },
                { text: "Parallel Bing Image Scraper (High-Res)", checked: true },
                { text: "Deep Market & Price Estimation Engine", checked: true },
                { text: "Unlimited Task History Storage", checked: true },
                { text: "Priority Worker Queue Execution", checked: true },
                { text: "Report & JSON Grid Exporting", checked: true },
                { text: "Custom API & Webhooks", checked: false },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs">
                  {item.checked ? (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
                  )}
                  <span className={item.checked ? "text-foreground font-medium" : "text-muted-foreground/50 line-through"}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            <Button
              onClick={() => {
                if (isPremium) {
                  router.push("/tasks/create");
                } else {
                  setPurchasingTier("PRO");
                }
              }}
              className="w-full rounded-xl h-11 font-semibold text-xs mt-6 gap-2 shadow-lg shadow-primary/25"
            >
              {isPremium ? (
                <>
                  <Crown className="h-4 w-4 fill-current" />
                  <span>Run Unlimited PRO Tasks</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  <span>Buy PRO Tier ({reg.symbol}{billingCycle === "monthly" ? reg.proMonthly : reg.proAnnual}/mo)</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Tier 3: Enterprise (Buyable) */}
        <Card className="rounded-2xl border border-purple-500/50 bg-card flex flex-col justify-between relative hover:border-purple-500 transition-all">
          <CardHeader className="p-6 pb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" /> Enterprise
              </span>
              {isPremium && (
                <span className="bg-purple-500/20 text-purple-300 text-[10px] px-2 py-0.5 rounded font-bold">
                  UNLOCKED
                </span>
              )}
            </div>
            <CardTitle className="text-3xl font-black">
              {reg.symbol}{billingCycle === "monthly" ? reg.entMonthly : reg.entAnnual} <span className="text-sm font-normal text-muted-foreground">/ month</span>
            </CardTitle>
            <CardDescription className="text-xs mt-2">
              For teams, agencies &amp; custom automated scraper pipelines.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 pt-0 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-3 pt-4 border-t border-border/40">
              <p className="text-xs font-bold text-foreground">Everything in PRO, plus:</p>
              {[
                { text: "Custom Web Scraper Targets", checked: true },
                { text: "Anti-Captcha & Bypass Engine", checked: true },
                { text: "Dedicated Worker Pool & 99.9% SLA", checked: true },
                { text: "Team Workspaces & Shared Folders", checked: true },
                { text: "Dedicated API Keys & Webhook Access", checked: true },
                { text: "24/7 Dedicated Priority Support", checked: true },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs">
                  <Check className="h-4 w-4 text-purple-400 shrink-0" />
                  <span className="text-foreground">{item.text}</span>
                </div>
              ))}
            </div>

            <Button
              onClick={() => {
                if (isPremium) {
                  router.push("/tasks/create");
                } else {
                  setPurchasingTier("ENTERPRISE");
                }
              }}
              className="w-full rounded-xl h-10 font-semibold text-xs mt-6 border border-purple-500/30 text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 gap-2"
            >
              <CreditCard className="h-4 w-4" />
              <span>Buy Enterprise ({reg.symbol}{billingCycle === "monthly" ? reg.entMonthly : reg.entAnnual}/mo)</span>
            </Button>
          </CardContent>
        </Card>

      </div>

      {/* Feature Comparison Matrix Table */}
      <div className="space-y-4 pt-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold">Feature Comparison Matrix</h2>
          <p className="text-xs text-muted-foreground">Compare details across all 3 HELIX plans ({reg.currency}).</p>
        </div>

        <div className="rounded-2xl border border-border/60 overflow-hidden bg-card text-xs">
          <div className="grid grid-cols-4 bg-muted/40 p-4 font-bold border-b border-border/60 text-muted-foreground">
            <div>Feature</div>
            <div className="text-center">Free Starter</div>
            <div className="text-center text-primary">PRO Tier ({reg.symbol}{reg.proMonthly}/mo)</div>
            <div className="text-center text-purple-400">Enterprise ({reg.symbol}{reg.entMonthly}/mo)</div>
          </div>

          {[
            { feat: "Query Rate Limit", free: "3 / 5 Hours", pro: "UNLIMITED", ent: "UNLIMITED" },
            { feat: "Image Extraction", free: "Up to 3 Images", pro: "High-Res Parallel Engine", ent: "Full Media Scraping" },
            { feat: "Data Estimation Engine", free: "Standard", pro: "Advanced Knowledge Fallback", ent: "Custom Model Tuning" },
            { feat: "Worker Queue", free: "Standard Queue", pro: "Priority Execution", ent: "Dedicated Worker Instance" },
            { feat: "Task Storage History", free: "Last 10 Tasks", pro: "Unlimited Storage", ent: "Unlimited & Backup" },
            { feat: "Access Pass Key", free: "Supported", pro: "Supported", ent: "Dedicated Voucher" },
          ].map((row, i) => (
            <div key={i} className="grid grid-cols-4 p-4 border-b border-border/40 hover:bg-muted/20 items-center">
              <div className="font-semibold">{row.feat}</div>
              <div className="text-center text-muted-foreground">{row.free}</div>
              <div className="text-center font-bold text-primary">{row.pro}</div>
              <div className="text-center font-semibold text-purple-400">{row.ent}</div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-4 pt-4">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
          <p className="text-xs text-muted-foreground">Everything you need to know about regional plans &amp; rate limits.</p>
        </div>

        <div className="space-y-2 max-w-3xl mx-auto">
          {[
            {
              q: "How does the free tier 5-hour rate limit work?",
              a: "Free accounts are limited to 3 research queries every 5 hours. Once you submit 3 queries, a 5-hour cooldown timer activates. You can either wait 5 hours or upgrade to PRO for zero wait times."
            },
            {
              q: "Does HELIX offer regional pricing?",
              a: "Yes! You can toggle between 5 major currencies (USD $, INR ₹, EUR €, GBP £, JPY ¥) at the top of the pricing page to view localized plans."
            },
            {
              q: "How do I redeem an access pass code?",
              a: "If you received an access key, simply enter it in the key redemption box at the top of this page or in Settings to unlock feature access."
            },
          ].map((faq, idx) => (
            <div key={idx} className="rounded-xl border border-border/60 bg-card overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-4 text-left flex items-center justify-between text-xs font-semibold hover:bg-muted/30 transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
              </button>
              {openFaq === idx && (
                <div className="p-4 pt-0 text-xs text-muted-foreground border-t border-border/30 bg-muted/10 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Checkout Modal */}
      <AnimatePresence>
        {purchasingTier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-card border border-border/80 rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-bold">Complete {purchasingTier} Checkout</h3>
                </div>
                <button
                  onClick={() => setPurchasingTier(null)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-2 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>Selected Tier:</span>
                  <span className="text-primary font-bold">{purchasingTier} Plan</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Billing Cycle:</span>
                  <span className="capitalize">{billingCycle} ({reg.currency})</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-foreground pt-2 border-t border-border/40">
                  <span>Total Amount Due:</span>
                  <span className="text-emerald-400">
                    {reg.symbol}
                    {purchasingTier === "PRO"
                      ? (billingCycle === "monthly" ? reg.proMonthly : reg.proAnnual)
                      : (billingCycle === "monthly" ? reg.entMonthly : reg.entAnnual)}
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <p className="font-semibold text-muted-foreground">Instant Activation Simulation:</p>
                <Button
                  onClick={handleConfirmPurchase}
                  disabled={processingCheckout}
                  className="w-full rounded-xl h-11 font-semibold gap-2 shadow-lg shadow-primary/25"
                >
                  {processingCheckout ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Confirm &amp; Activate {purchasingTier} Plan</span>
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
