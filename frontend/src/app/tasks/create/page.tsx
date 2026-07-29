"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight, Sparkles, Loader2, Zap, Globe, BarChart3,
  FileText, ShoppingCart, Search, X, Brain, TrendingUp,
  Keyboard, ChevronRight, Lightbulb,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

const CATEGORIES = [
  { id: "all", label: "All", icon: Sparkles },
  { id: "product", label: "Products", icon: ShoppingCart },
  { id: "market", label: "Market", icon: BarChart3 },
  { id: "news", label: "News", icon: Globe },
  { id: "research", label: "Research", icon: Brain },
  { id: "tech", label: "Tech", icon: Zap },
];

const EXAMPLE_PROMPTS = [
  { category: "product", icon: ShoppingCart, label: "Product Research", color: "text-blue-500", bg: "bg-blue-500/8 border-blue-500/20", prompt: "Compare the top 5 AI coding assistants in 2025 including pricing, features, and user reviews." },
  { category: "market", icon: BarChart3, label: "Market Analysis", color: "text-emerald-500", bg: "bg-emerald-500/8 border-emerald-500/20", prompt: "Analyze the current state of the electric vehicle market, major players, and growth trends." },
  { category: "news", icon: Globe, label: "News Summary", color: "text-purple-500", bg: "bg-purple-500/8 border-purple-500/20", prompt: "Summarize the latest developments in quantum computing from the past month." },
  { category: "research", icon: FileText, label: "Research Report", color: "text-amber-500", bg: "bg-amber-500/8 border-amber-500/20", prompt: "Research the best programming languages to learn in 2025 for AI and machine learning." },
  { category: "tech", icon: Search, label: "Competitor Intel", color: "text-rose-500", bg: "bg-rose-500/8 border-rose-500/20", prompt: "Find and compare pricing for cloud hosting (AWS vs GCP vs Azure) for a small SaaS startup." },
  { category: "tech", icon: Zap, label: "Quick Lookup", color: "text-cyan-500", bg: "bg-cyan-500/8 border-cyan-500/20", prompt: "What are the top trending open source projects on GitHub this week?" },
  { category: "market", icon: TrendingUp, label: "Stock Research", color: "text-green-500", bg: "bg-green-500/8 border-green-500/20", prompt: "Research the current stock performance and analyst outlook for major semiconductor companies." },
  { category: "product", icon: Brain, label: "AI Comparison", color: "text-indigo-500", bg: "bg-indigo-500/8 border-indigo-500/20", prompt: "Compare GPT-4, Claude 3.5, and Gemini 1.5 Pro for code generation use cases." },
];

const MAX_CHARS = 2000;

function CreateTaskForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [goal, setGoal] = useState(searchParams.get("q") || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  
  // Rate Limit Modal State
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitMsg, setRateLimitMsg] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [isRedeemingCoupon, setIsRedeemingCoupon] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = `${Math.max(140, ta.scrollHeight)}px`;
    }
  }, [goal]);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await api.post("/tasks/", { goal: goal.trim() });
      toast.success("Task created! Agent is starting...");
      router.push(`/tasks/${res.data.id}`);
    } catch (err: any) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.detail;

      if (status === 429) {
        setRateLimitMsg(msg || "Free tier rate limit reached (3 tasks per 5 hours).");
        setShowRateLimitModal(true);
      } else {
        toast.error(msg ?? "Failed to create task. Check backend connection.");
      }
      setIsSubmitting(false);
    }
  };

  const handleRedeemInlineCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    setIsRedeemingCoupon(true);
    try {
      await api.post("/auth/redeem-coupon", { code: couponInput.trim() });
      toast.success("🎉 Premium Unlocked! Resubmitting your query now...");
      setShowRateLimitModal(false);
      setCouponInput("");
      window.dispatchEvent(new Event("user-updated"));
      // Retry creating task
      const res = await api.post("/tasks/", { goal: goal.trim() });
      router.push(`/tasks/${res.data.id}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Invalid coupon code");
      setIsRedeemingCoupon(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const setPrompt = (prompt: string) => {
    setGoal(prompt);
    textareaRef.current?.focus();
  };

  const filteredPrompts = activeCategory === "all"
    ? EXAMPLE_PROMPTS
    : EXAMPLE_PROMPTS.filter((p) => p.category === activeCategory);

  const charPct = (goal.length / MAX_CHARS) * 100;
  const charColor = charPct > 90 ? "text-red-500" : charPct > 70 ? "text-amber-500" : "text-muted-foreground";

  return (
    <div className="flex-1 pb-16 max-w-3xl mx-auto w-full">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 text-center"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/25 bg-primary/8 text-xs font-medium text-primary mb-5">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          AI Agent Ready
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-3">
          What should I research?
        </h1>
        <p className="text-muted-foreground text-sm">
          Describe your research goal and the agent handles the rest.
        </p>
      </motion.div>

      {/* Tips & Tricks Guidance Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="mb-6 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-primary/5 to-purple-500/10 p-4 backdrop-blur-md shadow-sm"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
            <Lightbulb className="h-4 w-4 fill-amber-400/20 text-amber-400" />
            <span>Tips &amp; Tricks for Best Research Results</span>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono bg-muted/60 px-2 py-0.5 rounded-full border border-border/40">
            HELIX Prompt Guide
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-muted-foreground">
          <div className="flex items-start gap-2 bg-background/50 p-3 rounded-xl border border-border/50 shadow-xs">
            <span className="text-amber-400 font-extrabold text-sm">1.</span>
            <div>
              <strong className="text-foreground block mb-0.5">Be Specific &amp; Quantitative</strong>
              <p className="text-[11px] leading-tight">Include target dates, budget bounds, or specs (e.g. <em>"Top 5 laptops in 2025 under $1200"</em>).</p>
            </div>
          </div>
          <div className="flex items-start gap-2 bg-background/50 p-3 rounded-xl border border-border/50 shadow-xs">
            <span className="text-amber-400 font-extrabold text-sm">2.</span>
            <div>
              <strong className="text-foreground block mb-0.5">Ask for Comparisons</strong>
              <p className="text-[11px] leading-tight">Request head-to-head feature breakdowns, pros &amp; cons, pricing, or real user reviews.</p>
            </div>
          </div>
          <div className="flex items-start gap-2 bg-background/50 p-3 rounded-xl border border-border/50 shadow-xs">
            <span className="text-amber-400 font-extrabold text-sm">3.</span>
            <div>
              <strong className="text-foreground block mb-0.5">Request Visual Media</strong>
              <p className="text-[11px] leading-tight">Mention image extraction or visual data to automatically trigger media scraping &amp; galleries.</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Input card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <form onSubmit={handleSubmit}>
          <div className={`rounded-2xl border transition-all duration-200 ${
            focused
              ? "border-primary/40 shadow-lg shadow-primary/5 ring-1 ring-primary/20"
              : "border-border/60"
          } bg-card overflow-hidden`}>
            <div className="p-4 pb-2">
              <textarea
                ref={textareaRef}
                id="goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value.slice(0, MAX_CHARS))}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. Compare the latest iPhone and Samsung flagship models with pricing, camera specs, and real-world performance..."
                className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground/40 min-h-[140px]"
                rows={4}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-between px-4 py-3 border-t border-border/40 bg-muted/20">
              <div className="flex items-center gap-3">
                <span className={`text-[11px] font-mono ${charColor}`}>
                  {goal.length}/{MAX_CHARS}
                </span>
                {goal.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setGoal("")}
                    className="text-[11px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    <X className="h-3 w-3" /> Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:flex items-center gap-1 text-[11px] text-muted-foreground/50">
                  <Keyboard className="h-3 w-3" />
                  <span>Ctrl+Enter to submit</span>
                </span>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!goal.trim() || isSubmitting}
                  className="rounded-xl h-9 px-5 gap-2 font-semibold"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Zap className="h-3.5 w-3.5" />
                      Run Agent
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </motion.div>

      {/* Char progress bar */}
      {goal.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-2 h-0.5 bg-muted rounded-full overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              charPct > 90 ? "bg-red-500" : charPct > 70 ? "bg-amber-500" : "bg-primary"
            }`}
            style={{ width: `${Math.min(charPct, 100)}%` }}
          />
        </motion.div>
      )}

      {/* Category filter */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.14 }}
        className="mt-8 mb-4"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Quick Start Templates
          </p>
          <span className="text-[11px] text-muted-foreground">{filteredPrompts.length} templates</span>
        </div>

        {/* Category chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60"
                }`}
              >
                <Icon className="h-3 w-3" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Example prompt cards */}
      <AnimatePresence mode="popLayout">
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
        >
          {filteredPrompts.map((example, i) => {
            const Icon = example.icon;
            return (
              <motion.button
                key={example.prompt}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => setPrompt(example.prompt)}
                className={`text-left p-4 rounded-xl border transition-all hover:shadow-sm group ${example.bg} hover:border-current/30`}
              >
                <div className="flex items-start gap-3">
                  <div className={`h-8 w-8 rounded-xl bg-background/60 flex items-center justify-center flex-shrink-0 ${example.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`text-[11px] font-bold uppercase tracking-wide ${example.color}`}>
                        {example.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 group-hover:text-foreground transition-colors">
                      {example.prompt}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-muted-foreground flex-shrink-0 mt-0.5 transition-colors" />
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {/* Rate Limit Modal */}
      <AnimatePresence>
        {showRateLimitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-card border border-border/80 rounded-2xl p-6 shadow-2xl space-y-5 relative overflow-hidden"
            >
              {/* Top Accent Gradient */}
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 via-primary to-purple-500" />

              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <Zap className="h-5 w-5 fill-amber-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Query Limit Reached</h3>
                    <p className="text-xs text-muted-foreground">Free Tier Account Limit (3 queries / 5 hrs)</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRateLimitModal(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 space-y-1.5">
                <p className="font-semibold">⏱️ 5-Hour Wait Period Active</p>
                <p className="text-amber-200/80 leading-relaxed">
                  Free accounts can submit 3 queries every 5 hours. You can wait 5 hours for your queries to reset, OR enter your promo access key below to unlock PRO features.
                </p>
              </div>

              {/* Coupon Redemption Input */}
              <form onSubmit={handleRedeemInlineCoupon} className="space-y-3 pt-1">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Redeem Promo Access Key
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter access code..."
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-background border border-border/80 text-xs font-mono tracking-wider focus:outline-none focus:border-primary"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isRedeemingCoupon || !couponInput.trim()}
                    className="h-10 px-4 rounded-xl font-semibold gap-1.5 text-xs"
                  >
                    {isRedeemingCoupon ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <span>Redeem</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </div>
              </form>

              <div className="pt-2 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRateLimitModal(false)}
                  className="text-xs text-muted-foreground rounded-lg"
                >
                  I'll wait 5 hours
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CreateTaskPage() {
  return (
    <Suspense fallback={null}>
      <CreateTaskForm />
    </Suspense>
  );
}
