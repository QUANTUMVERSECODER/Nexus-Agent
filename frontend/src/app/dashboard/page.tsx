"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, CheckCircle, Cpu, Zap, Plus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OverviewChart, SuccessRateChart } from "@/components/dashboard/OverviewChart";
import api from "@/lib/api";

interface Task {
  id: number;
  goal: string;
  status: string;
  created_at: string;
}

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.08 },
  }),
};

export default function DashboardPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get("/tasks");
        setTasks(res.data.tasks || []);
      } catch {
        // Will redirect to login on 401 via interceptor
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const activeTasks = tasks.filter(
    (t) => t.status === "running" || t.status === "pending"
  ).length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const failedTasks = tasks.filter((t) => t.status === "failed").length;

  const stats = [
    { label: "Active Tasks", value: String(activeTasks), sub: "Currently running", icon: Activity },
    { label: "Completed", value: String(completedTasks), sub: `${failedTasks} failed`, icon: CheckCircle },
    { label: "Total Tasks", value: String(tasks.length), sub: "All time", icon: Cpu },
    { label: "Success Rate", value: tasks.length > 0 ? `${Math.round((completedTasks / tasks.length) * 100)}%` : "—", sub: "Overall", icon: Zap },
  ];

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <motion.h2
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-3xl font-bold tracking-tight"
        >
          Dashboard
        </motion.h2>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <Button
            className="rounded-xl inline-flex items-center justify-center gap-2"
            onClick={() => router.push("/tasks/create")}
          >
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </Button>
        </motion.div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={stat.label}
                  custom={i}
                  initial="hidden"
                  animate="show"
                  variants={cardVariants}
                >
                  <Card className="rounded-xl border shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Recent tasks list */}
          {tasks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              <Card className="rounded-xl border shadow-sm">
                <CardHeader>
                  <CardTitle>Recent Tasks</CardTitle>
                  <CardDescription>Your latest task submissions.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {tasks.slice(0, 10).map((task) => (
                      <div
                        key={task.id}
                        onClick={() => router.push(`/tasks/${task.id}`)}
                        className="flex items-center justify-between p-3 rounded-xl border hover:bg-muted/50 cursor-pointer transition-colors"
                      >
                        <div className="flex-1 min-w-0 mr-4">
                          <p className="font-medium truncate">{task.goal}</p>
                          <p className="text-xs text-muted-foreground">
                            Task #{task.id}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            task.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-500"
                              : task.status === "running"
                              ? "bg-blue-500/10 text-blue-500"
                              : task.status === "failed"
                              ? "bg-red-500/10 text-red-500"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {task.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.45 }}
              className="lg:col-span-4"
            >
              <Card className="rounded-xl border shadow-sm h-full">
                <CardHeader>
                  <CardTitle>Tasks Executed</CardTitle>
                  <CardDescription>Tasks executed autonomously per day.</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                  <OverviewChart />
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.55 }}
              className="lg:col-span-3"
            >
              <Card className="rounded-xl border shadow-sm h-full">
                <CardHeader>
                  <CardTitle>Success Rate</CardTitle>
                  <CardDescription>Nexus Agent completion rate over 24h.</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                  <SuccessRateChart />
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </>
      )}
    </div>
  );
}
