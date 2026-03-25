"use client";

import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Circle, Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";

interface TaskStep {
  id: number;
  step_name: string;
  status: string;
}

interface TaskData {
  id: number;
  goal: string;
  status: string;
  steps: TaskStep[];
  results: any[];
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const [task, setTask] = useState<TaskData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Poll the task status every 2 seconds
  useEffect(() => {
    const fetchTask = async () => {
      try {
        const res = await api.get(`/tasks/${id}`);
        setTask(res.data);
        // Stop polling once the task is completed or failed
        if (res.data.status === "completed" || res.data.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || "Failed to load task");
        if (pollRef.current) clearInterval(pollRef.current);
      }
    };

    fetchTask();
    pollRef.current = setInterval(fetchTask, 2000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [id, token]);

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
          <h2 className="text-xl font-bold">Error</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => router.push("/dashboard")}
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isCompleted = task.status === "completed";
  const isFailed = task.status === "failed";
  const totalSteps = task.steps.length || 5;
  const completedSteps = task.steps.filter(
    (s) => s.status === "completed"
  ).length;
  const progress = (completedSteps / totalSteps) * 100;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-3xl border rounded-xl shadow-sm bg-card p-8 sm:p-12 relative overflow-hidden">
        {/* Progress bar */}
        <div className="absolute top-0 left-0 w-full h-1 bg-muted">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>

        <div className="flex flex-col items-center mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight mb-2">
            {isCompleted
              ? "Task Completed"
              : isFailed
              ? "Task Failed"
              : "Task Execution in Progress"}
          </h2>
          <p className="text-muted-foreground max-w-lg">
            {isCompleted
              ? "Nexus Agent has finished executing your instructions."
              : isFailed
              ? "Something went wrong during execution."
              : "Please wait while Nexus Agent completes the operations."}
          </p>
          <p className="text-xs text-muted-foreground mt-2 italic truncate max-w-md">
            &quot;{task.goal}&quot;
          </p>
        </div>

        <div className="space-y-4">
          {task.steps.length > 0 ? (
            task.steps.map((step, index) => {
              const isFinished = step.status === "completed";
              const isActive = step.status === "running";
              const isWaiting = step.status === "pending";

              return (
                <motion.div
                  key={step.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.08 }}
                  className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
                    isActive
                      ? "bg-muted/50 border-border border"
                      : "border border-transparent"
                  }`}
                >
                  <div className="flex-shrink-0">
                    {isFinished ? (
                      <motion.div
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground"
                      >
                        <Check className="h-5 w-5" />
                      </motion.div>
                    ) : isActive ? (
                      <div className="h-8 w-8 rounded-full border-2 border-primary flex items-center justify-center relative">
                        <motion.div
                          className="absolute inset-0 rounded-full border-2 border-primary border-t-transparent"
                          animate={{ rotate: 360 }}
                          transition={{
                            repeat: Infinity,
                            duration: 1,
                            ease: "linear",
                          }}
                        />
                      </div>
                    ) : (
                      <div className="h-8 w-8 rounded-full border-2 border-muted flex items-center justify-center bg-background">
                        <Circle className="h-2 w-2 text-muted fill-muted" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4
                      className={`font-medium ${
                        isWaiting ? "text-muted-foreground" : ""
                      }`}
                    >
                      {step.step_name}
                    </h4>
                    {isActive && (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-sm text-muted-foreground mt-1"
                      >
                        Working on this stage...
                      </motion.p>
                    )}
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mr-2" />
              <span className="text-muted-foreground">
                Waiting for agent to start...
              </span>
            </div>
          )}
        </div>

        {/* Analysis result - Professional Report View */}
        {isCompleted && task.results && task.results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-xl border-2 border-primary/10 bg-muted/30 p-8 shadow-sm"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="h-1 w-8 bg-primary rounded-full" />
              <h3 className="text-xl font-bold tracking-tight">Final Report</h3>
            </div>

            <div className="space-y-8">
              {/* Summary Section */}
              <section>
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Executive Summary
                </h4>
                <p className="text-base leading-relaxed text-foreground/90 font-medium">
                  {task.results[0]?.result_data?.analysis?.summary || "No summary available."}
                </p>
              </section>

              {/* Recommendation Section */}
              <section className="bg-primary/5 rounded-lg p-5 border border-primary/10">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-primary mb-2">
                  Recommendation
                </h4>
                <p className="text-base leading-relaxed text-foreground/80">
                  {task.results[0]?.result_data?.analysis?.recommendation || "No recommendation provided."}
                </p>
              </section>

              {/* Items Section (If it's a list) */}
              {Array.isArray(task.results[0]?.result_data?.analysis?.details) && (
                <section>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    Key Findings
                  </h4>
                  <div className="grid gap-3">
                    {task.results[0]?.result_data?.analysis?.details.map((item: any, i: number) => (
                      <div key={i} className="flex gap-4 p-4 rounded-lg bg-background border border-border/50 group hover:border-primary/20 transition-colors">
                        <div className="flex-shrink-0 font-mono text-xs text-muted-foreground mt-0.5 w-4">
                          {String(i + 1).padStart(2, '0')}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm group-hover:text-primary transition-colors">
                            {typeof item === 'string' ? item : item.name || item.title || JSON.stringify(item)}
                          </p>
                          {item.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              
              {!Array.isArray(task.results[0]?.result_data?.analysis?.details) && task.results[0]?.result_data?.analysis?.details && (
                <section>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    Detailed Analysis
                  </h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {typeof task.results[0]?.result_data?.analysis?.details === 'string' 
                      ? task.results[0].result_data.analysis.details 
                      : JSON.stringify(task.results[0].result_data.analysis.details, null, 2)}
                  </p>
                </section>
              )}
            </div>
          </motion.div>
        )}

        {(isCompleted || isFailed) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 flex flex-col sm:flex-row justify-center gap-4"
          >
            <Button
              className="rounded-xl w-full sm:w-auto"
              onClick={() => router.push("/dashboard")}
            >
              Back to Dashboard
            </Button>
            <Button
              variant="outline"
              className="rounded-xl w-full sm:w-auto inline-flex items-center justify-center gap-2"
              onClick={() => router.push("/tasks/create")}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Start New Task</span>
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
