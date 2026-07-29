"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, CheckCircle, Cpu, Zap, Plus, Loader2, XCircle,
  ArrowUpRight, TrendingUp, Clock, BarChart3, Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OverviewChart, SuccessRateChart } from "@/components/dashboard/OverviewChart";
import { StatCardSkeleton, TaskListSkeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";

interface Task {
  id: number;
  goal: string;
  status: string;
  created_at: string;
}

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function timeAgo(dateString: string) {
  try {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return new Date(dateString).toLocaleDateString();
  } catch {
    return "—";
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get("/tasks/");
        // API returns a plain array, not { tasks: [] }
        setTasks(Array.isArray(res.data) ? res.data : []);
      } catch {
        // Will redirect to login on 401 via interceptor
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
    // Refresh every 10s to catch running tasks
    const interval = setInterval(fetchTasks, 10000);
    return () => clearInterval(interval);
  }, []);

  const active = tasks.filter((t) => t.status === "running" || t.status === "pending").length;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const failed = tasks.filter((t) => t.status === "failed").length;
  const rate = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  const stats = [
    { label: "Active", value: String(active), sub: "Running now", icon: Cpu, accent: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    { label: "Success Rate", value: tasks.length > 0 ? `${rate}%` : "—", sub: "Overall", icon: Zap, accent: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { label: "Completed", value: String(completed), sub: "Total done", icon: CheckCircle, accent: "text-sky-600 dark:text-sky-400", bg: "bg-sky-500/10", border: "border-sky-500/20" },
    { label: "Failed", value: String(failed), sub: "Errors", icon: XCircle, accent: "text-red-600 dark:text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
  ];

  return (
    <div className="flex-1 space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold tracking-tight"
          >
            Overview
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground text-sm mt-1"
          >
            Real-time status of your autonomous agents.
          </motion.p>
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
          <Button
            nativeButton={false}
            render={<Link href="/tasks/create" />}
            size="sm"
            className="rounded-xl gap-2 font-semibold h-9 px-4"
          >
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </motion.div>
      </div>

      {loading ? (
        <div className="space-y-8">
          <StatCardSkeleton />
          <div className="grid gap-6 grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-border/60 p-5 space-y-4">
                <div className="h-4 w-32 bg-muted/60 rounded animate-pulse" />
                <TaskListSkeleton count={5} />
              </div>
            </div>
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-border/60 p-5 space-y-3">
                <div className="h-4 w-28 bg-muted/60 rounded animate-pulse" />
                <div className="h-[200px] bg-muted/30 rounded-lg animate-pulse" />
              </div>
              <div className="rounded-xl border border-border/60 p-5 space-y-3">
                <div className="h-4 w-24 bg-muted/60 rounded animate-pulse" />
                <div className="h-[200px] bg-muted/30 rounded-lg animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-8">
          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <motion.div key={s.label} variants={fadeUp}>
                  <Card className={`rounded-xl border ${s.border} overflow-hidden hover-lift`}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-5">
                      <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {s.label}
                      </CardTitle>
                      <div className={`h-9 w-9 rounded-xl ${s.bg} ${s.accent} flex items-center justify-center`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </CardHeader>
                    <CardContent className="pb-5">
                      <div className="text-3xl font-bold tracking-tight">{s.value}</div>
                      <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Main grid */}
          <div className="grid gap-6 grid-cols-1 lg:grid-cols-12">
            {/* Tasks list */}
            <motion.div variants={fadeUp} className="lg:col-span-7">
              <Card className="rounded-xl border border-border/60 h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <Activity className="h-4 w-4 text-primary" />
                        Recent Tasks
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Latest task execution history
                      </CardDescription>
                    </div>
                    {tasks.length > 0 && (
                      <span className="text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                        {tasks.length} total
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {tasks.length === 0 ? (
                    <div className="text-center py-14 space-y-4">
                      <div className="h-14 w-14 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto">
                        <Sparkles className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">No tasks yet</p>
                        <p className="text-muted-foreground text-xs mt-0.5">Deploy your first AI agent to get started.</p>
                      </div>
                      <Button nativeButton={false} render={<Link href="/tasks/create" />} variant="default" size="sm" className="rounded-xl h-8 px-4 text-xs">
                        <Plus className="h-3.5 w-3.5 mr-1.5" /> Create task
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <AnimatePresence mode="popLayout">
                        {tasks.slice(0, 7).map((task, i) => (
                          <motion.div
                            key={task.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.2, delay: i * 0.04 }}
                          >
                            <div
                              onClick={() => router.push(`/tasks/${task.id}`)}
                              className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 cursor-pointer transition-all group"
                            >
                              {/* Status dot */}
                              <div className={`h-2 w-2 rounded-full flex-shrink-0 ${
                                task.status === "completed" ? "bg-emerald-500" :
                                task.status === "running" ? "bg-amber-500 animate-pulse" :
                                task.status === "failed" ? "bg-red-500" :
                                "bg-muted-foreground/30"
                              }`} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate group-hover:text-foreground transition-colors">
                                  {task.goal}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[11px] text-muted-foreground font-mono">#{task.id}</span>
                                  {task.created_at && (
                                    <>
                                      <span className="text-muted-foreground/30">·</span>
                                      <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                                        <Clock className="h-2.5 w-2.5" />
                                        {timeAgo(task.created_at)}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                task.status === "completed" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" :
                                task.status === "running" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" :
                                task.status === "failed" ? "bg-red-500/10 text-red-600 dark:text-red-400" :
                                "bg-muted text-muted-foreground"
                              }`}>
                                {task.status}
                              </span>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      {tasks.length > 7 && (
                        <div className="pt-2 border-t border-border/40 mt-2">
                          <Button nativeButton={false} render={<Link href="/history" />} variant="ghost" size="sm" className="w-full text-xs text-muted-foreground hover:text-foreground rounded-xl">
                            View all {tasks.length} tasks <ArrowUpRight className="h-3 w-3 ml-1" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Charts */}
            <div className="lg:col-span-5 space-y-6">
              <motion.div variants={fadeUp}>
                <Card className="rounded-xl border border-border/60">
                  <CardHeader className="pb-2">
                    <div>
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                        Tasks Executed
                      </CardTitle>
                      <CardDescription className="text-xs">Last 7 days</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="pl-1 pr-3 pb-4">
                    <OverviewChart tasks={tasks} />
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={fadeUp}>
                <Card className="rounded-xl border border-border/60">
                  <CardHeader className="pb-2">
                    <div>
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Success Rate
                      </CardTitle>
                      <CardDescription className="text-xs">By day</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="pl-1 pr-3 pb-4">
                    <SuccessRateChart tasks={tasks} />
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
