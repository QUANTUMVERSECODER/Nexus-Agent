"use client";

import { useState, useEffect, useRef, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, Circle, Loader2, AlertCircle, Terminal, Zap,
  ArrowLeft, Download, FileText, Lightbulb, Info,
  RefreshCw, Trash2, Copy, StopCircle, ChevronRight,
  Clock, BarChart2, ListChecks,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TaskDetailSkeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface TaskStep { id: number; step_name: string; status: string; }
interface TaskResultData {
  plan?: string[];
  extracted_items?: number;
  analysis?: {
    summary?: string;
    recommendation?: string;
    details?: Record<string, unknown>[] | string;
  };
}
interface TaskData {
  id: number;
  goal: string;
  status: string;
  created_at?: string;
  steps: TaskStep[];
  results: { id: number; result_data: TaskResultData; created_at: string }[];
}

type ResultTab = "summary" | "plan" | "details" | "images";

const STEP_ICONS = {
  completed: <Check className="h-3.5 w-3.5" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
  failed: <AlertCircle className="h-3.5 w-3.5" />,
  pending: <Circle className="h-3.5 w-3.5" />,
};

function parsePlanSteps(plan: any): string[] {
  if (!plan) return [];
  let stepsList: any[] = [];
  if (typeof plan === "string") {
    try {
      const parsed = JSON.parse(plan);
      return parsePlanSteps(parsed);
    } catch {
      stepsList = plan.split("\n");
    }
  } else if (Array.isArray(plan)) {
    const joined = plan.join("\n");
    if (joined.includes('"steps":') || joined.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(joined);
        if (parsed.steps && Array.isArray(parsed.steps)) {
          return parsed.steps.map((s: any) => String(s).trim()).filter(Boolean);
        }
      } catch {
        // Fallback filter below
      }
    }
    stepsList = plan;
  } else if (typeof plan === "object" && plan !== null) {
    if (Array.isArray(plan.steps)) return plan.steps.map((s: any) => String(s).trim()).filter(Boolean);
    if (Array.isArray(plan.plan)) return plan.plan.map((s: any) => String(s).trim()).filter(Boolean);
  }

  return stepsList
    .map((s) => String(s).trim())
    .filter((s) => s && s !== "{" && s !== "}" && s !== "]" && s !== "[" && !s.startsWith('"steps":'))
    .map((s) => s.replace(/^["']|["'],?$/g, "").trim())
    .filter(Boolean);
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    running: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    failed: "bg-red-500/10 text-red-500 border-red-500/20",
    pending: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border", map[status] ?? map.pending)}>
      {status === "running" && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />}
      {status}
    </span>
  );
}

function timeAgo(dateString?: string) {
  if (!dateString) return "—";
  try {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(dateString).toLocaleDateString();
  } catch { return "—"; }
}

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const [task, setTask] = useState<TaskData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("summary");
  const [deleting, setDeleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied">("idle");
  const streamControllerRef = useRef<AbortController | null>(null);
  const logBottomRef = useRef<HTMLDivElement>(null);

  // Standard polling (every 1.5s) to bypass EventSource auth header limitations
  const startPolling = useCallback(() => {
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/tasks/${id}`);
        setTask(res.data);
        if (res.data.status === "completed" || res.data.status === "failed") {
          clearInterval(interval);
        }
      } catch {
        clearInterval(interval);
      }
    }, 1500);
    return interval;
  }, [id]);

  useEffect(() => {
    let isMounted = true;
    let pollInterval: NodeJS.Timeout | null = null;
    
    const fetchTask = async () => {
      try {
        const res = await api.get(`/tasks/${id}`);
        if (!isMounted) return;
        setTask(res.data);
        if (res.data.status === "pending" || res.data.status === "running") {
          pollInterval = startPolling();
        }
      } catch {
        if (isMounted) setError("Task not found or you don't have access.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchTask();
    return () => {
      isMounted = false;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [id, startPolling]);

  // Auto-scroll logs
  useEffect(() => {
    logBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [task?.steps]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tasks/${id}`);
      toast.success("Task deleted");
      router.push("/history");
    } catch {
      toast.error("Failed to delete task");
      setDeleting(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post(`/tasks/${id}/cancel`);
      toast.success("Task cancelled");
      const res = await api.get(`/tasks/${id}`);
      setTask(res.data);
    } catch (e: unknown) {
      toast.error((e as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Failed to cancel task");
    } finally {
      setCancelling(false);
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await api.post(`/tasks/${id}/retry`);
      toast.success("Task re-queued");
      router.push(`/tasks/${res.data.id}`);
    } catch {
      toast.error("Failed to retry task");
      setRetrying(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
      toast.success("Copied to clipboard");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleExportJSON = () => {
    if (!task) return;
    const blob = new Blob([JSON.stringify(task, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `task-${task.id}-result.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportText = () => {
    if (!task || !task.results[0]) return;
    const r = task.results[0].result_data;
    const lines = [
      `# Task Report: ${task.goal}`,
      `Status: ${task.status}`,
      `Task ID: ${task.id}`,
      "",
      "## Summary",
      r.analysis?.summary ?? "No summary.",
      "",
      "## Recommendation",
      r.analysis?.recommendation ?? "No recommendation.",
      "",
      "## Execution Plan",
      ...(r.plan ?? []).map((s, i) => `${i + 1}. ${s}`),
      "",
      "## Details",
      typeof r.analysis?.details === "string"
        ? r.analysis.details
        : JSON.stringify(r.analysis?.details ?? [], null, 2),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `task-${task.id}-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Derived data ─────────────────────────────────────
  const result = task?.results?.[0]?.result_data;
  const analysis = result?.analysis;
  const completedSteps = task?.steps?.filter((s) => s.status === "completed").length ?? 0;
  const totalSteps = task?.steps?.length ?? 0;
  const progress = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const isActive = task?.status === "running" || task?.status === "pending";

  const tabs: { id: ResultTab; label: string; icon: typeof Info }[] = [
    { id: "summary", label: "Summary", icon: Info },
    { id: "plan", label: "Plan", icon: ListChecks },
    { id: "details", label: "Details", icon: BarChart2 },
    { id: "images", label: "Images", icon: BarChart2 },
  ];

  // ── Render states ─────────────────────────────────────
  if (loading) return <TaskDetailSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 flex items-center justify-center">
          <AlertCircle className="h-6 w-6 text-destructive" />
        </div>
        <div>
          <p className="font-semibold text-base">{error}</p>
          <p className="text-sm text-muted-foreground mt-1">Check the task ID or try from History.</p>
        </div>
        <Button variant="outline" className="rounded-xl" onClick={() => router.push("/history")}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to History
        </Button>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="flex-1 pb-16 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-xl h-8 px-2.5 gap-1.5 text-muted-foreground hover:text-foreground -ml-1"
            onClick={() => router.push("/history")}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> History
          </Button>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40" />
          <span className="text-sm text-muted-foreground font-mono">#{task.id}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <h1 className="text-2xl font-bold tracking-tight leading-snug">
              {task.goal}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={task.status} />
              {task.created_at && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {timeAgo(task.created_at)}
                </span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isActive && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl h-8 px-3 gap-1.5 text-xs border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <StopCircle className="h-3.5 w-3.5" />}
                Cancel
              </Button>
            )}
            {(task.status === "failed" || task.status === "completed") && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl h-8 px-3 gap-1.5 text-xs"
                onClick={handleRetry}
                disabled={retrying}
              >
                {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Retry
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="rounded-xl h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left — Results / Logs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-8 space-y-4"
        >
          {/* Execution Log */}
          <Card className="rounded-xl border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Terminal className="h-4 w-4 text-muted-foreground" />
                Execution Log
              </CardTitle>
            </CardHeader>
            <CardContent>
              {task.steps.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Waiting for agent to start...</p>
                </div>
              ) : (
                <div className="space-y-1.5 font-mono text-xs">
                  <AnimatePresence>
                    {task.steps.map((step, i) => (
                      <motion.div
                        key={step.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: i * 0.04 }}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg",
                          step.status === "running" ? "bg-amber-500/5" :
                          step.status === "completed" ? "bg-emerald-500/5" :
                          step.status === "failed" ? "bg-red-500/5" : "bg-muted/20"
                        )}
                      >
                        <div className={cn(
                          "flex-shrink-0",
                          step.status === "completed" ? "text-emerald-500" :
                          step.status === "running" ? "text-amber-500" :
                          step.status === "failed" ? "text-red-500" : "text-muted-foreground/30"
                        )}>
                          {STEP_ICONS[step.status as keyof typeof STEP_ICONS] ?? <Circle className="h-3.5 w-3.5" />}
                        </div>
                        <span className={cn(
                          "flex-1",
                          step.status === "completed" ? "text-foreground" :
                          step.status === "running" ? "text-amber-600 dark:text-amber-400" :
                          "text-muted-foreground"
                        )}>
                          {step.step_name}
                        </span>
                        <span className={cn(
                          "text-[10px] uppercase tracking-wide font-semibold",
                          step.status === "completed" ? "text-emerald-500" :
                          step.status === "running" ? "text-amber-500" :
                          step.status === "failed" ? "text-red-500" : "text-muted-foreground/40"
                        )}>
                          {step.status}
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <div ref={logBottomRef} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Results — tabbed */}
          {result && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      Results
                    </CardTitle>
                    <button
                      onClick={() => handleCopy(JSON.stringify(result, null, 2))}
                      className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-muted/40"
                    >
                      <Copy className="h-3 w-3" />
                      {copyState === "copied" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Tab bar */}
                  <div className="flex gap-0.5 mt-3 border-b border-border/50 -mx-6 px-6">
                    {tabs.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={cn(
                            "flex items-center gap-1.5 text-xs font-medium px-3 py-2 border-b-2 transition-all -mb-px",
                            isActive
                              ? "border-primary text-primary"
                              : "border-transparent text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </CardHeader>

                <CardContent className="pt-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                    >
                      {/* Summary Tab */}
                      {activeTab === "summary" && (
                        <div className="space-y-4">
                          <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/20 border border-border/40">
                            <Info className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                            <p className="text-sm leading-relaxed">
                              {analysis?.summary ?? "No summary available."}
                            </p>
                          </div>
                          {analysis?.recommendation && (
                            <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
                              <Lightbulb className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-1.5">Recommendation</p>
                                <p className="text-sm leading-relaxed">{analysis.recommendation}</p>
                              </div>
                            </div>
                          )}
                          {result.extracted_items !== undefined && (
                            <div className="text-xs text-muted-foreground">
                              📊 {result.extracted_items} data points extracted and analyzed
                            </div>
                          )}
                        </div>
                      )}

                      {/* Plan Tab */}
                      {activeTab === "plan" && (
                        <div className="space-y-2">
                          {(() => {
                            const cleanedPlan = parsePlanSteps(result.plan);
                            return cleanedPlan.length > 0 ? (
                              cleanedPlan.map((step, i) => (
                                <motion.div
                                  key={i}
                                  initial={{ opacity: 0, x: -8 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: i * 0.04 }}
                                  className="flex items-start gap-3 p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors"
                                >
                                  <div className="h-6 w-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0">
                                    {i + 1}
                                  </div>
                                  <p className="text-sm leading-relaxed flex-1 mt-0.5">{step}</p>
                                </motion.div>
                              ))
                            ) : (
                              <p className="text-sm text-muted-foreground py-4">No plan steps recorded.</p>
                            );
                          })()}
                        </div>
                      )}

                      {/* Details Tab */}
                      {activeTab === "details" && (
                        <div>
                          {analysis?.details ? (
                            typeof analysis.details === "string" ? (
                              <p className="text-sm leading-relaxed whitespace-pre-wrap">{analysis.details}</p>
                            ) : Array.isArray(analysis.details) && analysis.details.length > 0 ? (
                              <div className="space-y-2">
                                {analysis.details.map((item, i) => (
                                  <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.03 }}
                                    className="p-3 rounded-xl border border-border/40 bg-muted/10 hover:bg-muted/20 transition-colors"
                                  >
                                     {Object.entries(item).map(([key, val]) => {
                                       const lowerKey = key.toLowerCase();
                                       const strVal = String(val ?? "").trim();
                                       const isImgKey = lowerKey.includes("image") || lowerKey.includes("img") || lowerKey.includes("photo") || lowerKey.includes("pic") || lowerKey.includes("thumb");
                                       const isImgUrl = strVal.startsWith("http://") || strVal.startsWith("https://") || strVal.startsWith("//") || strVal.includes("bing.net") || strVal.includes("/th?id=");
                                       
                                       if ((isImgKey || isImgUrl) && strVal.length > 10 && !strVal.includes(" ")) {
                                         const imgSrc = strVal.startsWith("//") ? `https:${strVal}` : strVal;
                                         return (
                                           <div key={key} className="mt-2 mb-3">
                                             <span className="text-muted-foreground font-medium capitalize text-xs block mb-1">{key}:</span>
                                             {/* eslint-disable-next-line @next/next/no-img-element */}
                                             <img
                                               src={imgSrc}
                                               alt={String(item.Name || item.name || "Result Image")}
                                               className="w-full max-w-[320px] max-h-48 object-cover rounded-lg border border-border/40 shadow-sm"
                                               loading="lazy"
                                               onError={(e) => {
                                                 const parent = e.currentTarget.parentElement;
                                                 if (parent) parent.style.display = "none";
                                               }}
                                             />
                                           </div>
                                         );
                                       }
                                       return (
                                         <div key={key} className="flex gap-2 text-sm">
                                           <span className="text-muted-foreground font-medium capitalize min-w-[80px] flex-shrink-0">{key}:</span>
                                           <span className="text-foreground break-words">{String(val ?? "—")}</span>
                                         </div>
                                       );
                                     })}
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground py-4">No structured details available.</p>
                            )
                          ) : (
                            <p className="text-sm text-muted-foreground py-4">No details available.</p>
                          )}
                        </div>
                      )}

                      {/* Images Tab */}
                      {activeTab === "images" && (
                        <div>
                          {(() => {
                            const imageItems = Array.isArray(analysis?.details)
                              ? analysis.details
                                  .map((item: Record<string, unknown>) => {
                                    const imgEntry = Object.entries(item).find(
                                      ([k, v]) =>
                                        k.toLowerCase().includes("image") &&
                                        typeof v === "string" &&
                                        (String(v).startsWith("http://") || String(v).startsWith("https://"))
                                    );
                                    if (!imgEntry) return null;
                                    return {
                                      url: String(imgEntry[1]),
                                      name: String(item.Name || item.name || "Image"),
                                    };
                                  })
                                  .filter(Boolean)
                              : [];
                            if (imageItems.length === 0) {
                              return (
                                <p className="text-sm text-muted-foreground py-8 text-center">
                                  No images were found for this search.
                                </p>
                              );
                            }
                            return (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {imageItems.map((img: { url: string; name: string } | null, i: number) =>
                                  img ? (
                                    <motion.div
                                      key={i}
                                      initial={{ opacity: 0, scale: 0.95 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ delay: i * 0.05 }}
                                      className="group relative rounded-xl overflow-hidden border border-border/40 bg-muted/10 hover:border-primary/30 transition-all"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={img.url}
                                        alt={img.name}
                                        className="w-full h-36 object-cover"
                                        loading="lazy"
                                        onError={(e) => {
                                          e.currentTarget.parentElement!.style.display = "none";
                                        }}
                                      />
                                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                                        <p className="text-[11px] text-white font-medium truncate">{img.name}</p>
                                      </div>
                                    </motion.div>
                                  ) : null
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Running state placeholder */}
          {isActive && !result && (
            <Card className="rounded-xl border border-amber-500/20 bg-amber-500/3">
              <CardContent className="py-8 text-center space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-amber-500 mx-auto" />
                <p className="text-sm font-medium">Agent is working...</p>
                <p className="text-xs text-muted-foreground">Results will appear here when the task completes.</p>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Right — Sidebar panel */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-4 space-y-4"
        >
          {/* Progress */}
          <Card className="rounded-xl border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">{completedSteps}/{totalSteps} steps</span>
                  <span className="font-semibold">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2 rounded-full" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border/40 p-3 text-center">
                  <p className="text-2xl font-bold tracking-tight">{totalSteps}</p>
                  <p className="text-[11px] text-muted-foreground">Steps</p>
                </div>
                <div className="rounded-xl border border-border/40 p-3 text-center">
                  <p className="text-2xl font-bold tracking-tight text-emerald-500">{completedSteps}</p>
                  <p className="text-[11px] text-muted-foreground">Done</p>
                </div>
              </div>

              {result?.extracted_items !== undefined && (
                <div className="rounded-xl bg-primary/5 border border-primary/15 p-3 text-center">
                  <p className="text-2xl font-bold tracking-tight text-primary">{result.extracted_items}</p>
                  <p className="text-[11px] text-muted-foreground">Data Points</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task Meta */}
          <Card className="rounded-xl border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Task Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: "ID", value: `#${task.id}` },
                { label: "Status", value: task.status },
                { label: "Created", value: timeAgo(task.created_at) },
                { label: "Steps", value: String(totalSteps) },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm py-1.5 border-b border-border/30 last:border-0">
                  <span className="text-muted-foreground text-xs">{label}</span>
                  <span className="font-medium text-xs capitalize">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="rounded-xl border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full rounded-xl justify-start gap-2 h-9 text-xs"
                onClick={handleRetry}
                disabled={retrying || isActive}
              >
                {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Re-run Task
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="w-full rounded-xl justify-start gap-2 h-9 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Delete Task
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
