"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Filter, CheckCircle2, XCircle, Loader2,
  ArrowRight, Clock, Activity, Plus, Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TaskListSkeleton } from "@/components/ui/skeleton";
import api from "@/lib/api";

interface Task {
  id: number;
  goal: string;
  status: string;
  created_at: string;
}

function timeAgo(dateString: string) {
  try {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return new Date(dateString).toLocaleDateString();
  } catch { return "—"; }
}

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  completed: CheckCircle2,
  failed: XCircle,
  running: Loader2,
  pending: Activity,
};

export default function HistoryPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get("/tasks/");
        // API returns a plain array, not { tasks: [] }
        setTasks(Array.isArray(res.data) ? res.data : []);
      } catch {
        // Auth interceptor handles errors
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.goal.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === "all" || task.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const handleDelete = async (e: React.MouseEvent, taskId: number) => {
    e.stopPropagation();
    setDeletingId(taskId);
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast.success("Task deleted");
    } catch {
      toast.error("Failed to delete task");
    } finally {
      setDeletingId(null);
    }
  };

  const statusDot = (status: string) => {
    if (status === "completed") return "bg-emerald-500";
    if (status === "running") return "bg-amber-500 animate-pulse";
    if (status === "failed") return "bg-red-500";
    return "bg-muted-foreground/30";
  };

  const statusBadge = (status: string) => {
    if (status === "completed") return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
    if (status === "running") return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
    if (status === "failed") return "bg-red-500/10 text-red-600 dark:text-red-400";
    return "bg-muted text-muted-foreground";
  };

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const failedCount = tasks.filter((t) => t.status === "failed").length;
  const runningCount = tasks.filter((t) => t.status === "running" || t.status === "pending").length;

  return (
    <div className="flex-1 space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold tracking-tight"
          >
            Task History
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground text-sm mt-1"
          >
            All previously executed tasks and their results.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2"
        >
          <Button
            size="sm"
            className="rounded-xl h-9 px-4 gap-1.5 font-medium text-sm"
            onClick={() => router.push("/tasks/create")}
          >
            <Plus className="h-3.5 w-3.5" /> New Task
          </Button>
        </motion.div>
      </div>

      {/* Stats strip */}
      {!loading && tasks.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="flex gap-4 flex-wrap"
        >
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{completedCount} completed</span>
          </div>
          {failedCount > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="h-2 w-2 rounded-full bg-red-500" />
              <span>{failedCount} failed</span>
            </div>
          )}
          {runningCount > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              <span>{runningCount} running</span>
            </div>
          )}
        </motion.div>
      )}

      {/* Search + Filter */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex items-center gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <Input
            placeholder="Search tasks..."
            className="pl-10 h-9 rounded-xl text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger render={
            <Button variant="outline" size="sm" className="h-9 rounded-xl gap-1.5 font-medium text-sm min-w-[110px]">
              <Filter className="h-3.5 w-3.5" />
              <span className="capitalize">{filterStatus}</span>
            </Button>
          } />
          <DropdownMenuContent align="end" className="rounded-xl min-w-[140px]">
            {["all", "completed", "running", "failed", "pending"].map((s) => (
              <DropdownMenuItem
                key={s}
                className="capitalize cursor-pointer text-sm rounded-lg"
                onClick={() => setFilterStatus(s)}
              >
                {s !== "all" && <div className={`h-1.5 w-1.5 rounded-full mr-2 ${statusDot(s)}`} />}
                {s}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </motion.div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-muted/10 animate-pulse">
              <div className="h-2.5 w-2.5 rounded-full bg-muted/60 flex-shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-3.5 w-3/4 bg-muted/60 rounded" />
                <div className="h-2.5 w-32 bg-muted/40 rounded" />
              </div>
              <div className="h-5 w-16 bg-muted/60 rounded-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task, i) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25, delay: i * 0.025 }}
                >
                  <div
                    className="flex items-center gap-4 p-4 rounded-xl border border-border/60 hover:bg-muted/25 cursor-pointer transition-all group"
                    onClick={() => router.push(`/tasks/${task.id}`)}
                  >
                    {/* Status dot */}
                    <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${statusDot(task.status)}`} />

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate group-hover:text-foreground transition-colors">
                        {task.goal}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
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

                    <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full flex-shrink-0 ${statusBadge(task.status)}`}>
                      {task.status}
                    </span>

                    {/* Delete button */}
                    <button
                      className="opacity-0 group-hover:opacity-100 h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all flex-shrink-0"
                      onClick={(e) => handleDelete(e, task.id)}
                    >
                      {deletingId === task.id
                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        : <Trash2 className="h-3.5 w-3.5" />}
                    </button>

                    <ArrowRight className="h-4 w-4 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors flex-shrink-0" />
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-24 text-center space-y-6"
              >
                <div className="space-y-3">
                  <div className="h-14 w-14 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto">
                    <Activity className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">
                      {searchQuery ? "No tasks match your search" : "No tasks yet"}
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5 max-w-sm">
                      {searchQuery
                        ? "Try adjusting your search query or filter."
                        : "Deploy your first autonomous agent to get started."}
                    </p>
                  </div>
                </div>
                {!searchQuery && (
                  <Button
                    size="sm"
                    className="rounded-xl h-9 px-5"
                    onClick={() => router.push("/tasks/create")}
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Create Task
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
