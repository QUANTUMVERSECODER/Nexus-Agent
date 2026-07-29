"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Bot, Zap, Shield, Activity, Terminal, ChevronRight, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HelixLogo } from "@/components/ui/HelixLogo";

const features = [
  {
    icon: Bot,
    title: "Autonomous Execution",
    description: "Provide a goal and HELIX handles everything from start to finish — no manual steps needed.",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: Globe,
    title: "Multi-Engine Search",
    description: "Intelligently searches across Bing, DuckDuckGo, and SearX to find the most relevant data.",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Shield,
    title: "AI Reasoning",
    description: "Advanced cognitive models powered by Groq understand your intent and produce structured insights.",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    icon: Activity,
    title: "Real-time Monitoring",
    description: "Watch the agent work live via SSE streaming — step-by-step transparency on every task.",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
];

const EXAMPLE_TASKS = [
  "Compare iPhone 17 vs Samsung Galaxy S25 prices and reviews",
  "Summarize the latest AI research trends from the past month",
  "Find the best cloud hosting options for a Node.js SaaS startup",
  "Analyze the current state of the electric vehicle market",
];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col min-h-[calc(100vh-3.5rem)]">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-28 md:py-40 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-primary/3 rounded-full blur-2xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl relative"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/25 bg-primary/8 text-xs font-medium text-primary mb-8"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Powered by Groq AI · Now Available
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.6 }}
            className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-[1.05]"
          >
            Research anything.{" "}
            <span className="text-primary">Instantly.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="text-base md:text-lg text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed"
          >
            Deploy autonomous AI agents that search the web, extract data,
            and deliver comprehensive reports — all in seconds.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Button
              size="lg"
              className="rounded-xl px-8 h-12 text-base font-semibold gap-2"
              onClick={() => router.push("/tasks/create")}
            >
              <Zap className="h-4 w-4" />
              Start Researching
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-xl px-8 h-12 text-base font-semibold"
              onClick={() => router.push("/dashboard")}
            >
              View Dashboard
            </Button>
          </motion.div>
        </motion.div>

        {/* Live task examples */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-20 w-full max-w-2xl relative"
        >
          <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm overflow-hidden shadow-xl shadow-black/5">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40 bg-muted/30">
              <div className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              <div className="ml-2 flex items-center gap-1.5">
                <Terminal className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-mono">nexus-agent — live</span>
              </div>
            </div>
            <div className="p-4 font-mono text-xs space-y-2">
              {EXAMPLE_TASKS.map((task, i) => (
                <motion.div
                  key={task}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.55 + i * 0.12 }}
                  className="flex items-start gap-2"
                >
                  <span className="text-primary/60 flex-shrink-0">›</span>
                  <span className="text-muted-foreground leading-relaxed">{task}</span>
                  {i === 0 && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 1, 0] }}
                      transition={{ delay: 1, duration: 1.5, repeat: Infinity }}
                      className="text-emerald-500 flex-shrink-0 ml-auto"
                    >
                      ✓
                    </motion.span>
                  )}
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.1 }}
                className="flex items-center gap-2 text-primary/60"
              >
                <span>›</span>
                <span className="border-r border-primary/60 animate-pulse">&nbsp;</span>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 border-t border-border/40">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">
              Built for serious research
            </h2>
            <p className="text-muted-foreground text-sm md:text-base max-w-md mx-auto">
              Enterprise-grade AI intelligence, designed for speed and accuracy.
            </p>
          </div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  variants={fadeUp}
                  className="rounded-2xl border border-border/60 p-6 hover:bg-muted/20 hover:border-border transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <div className={`h-10 w-10 rounded-xl ${feature.bg} ${feature.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm mb-1.5">{feature.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 border-t border-border/40">
        <div className="container mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              Ready to deploy your first agent?
            </h2>
            <p className="text-muted-foreground text-sm md:text-base">
              Join the future of autonomous research. No setup required.
            </p>
            <Button
              size="lg"
              className="rounded-xl px-10 h-12 text-base font-semibold gap-2"
              onClick={() => router.push("/tasks/create")}
            >
              Get Started Free <ChevronRight className="h-4 w-4" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-10 px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 bg-muted/40 border border-border/60 rounded-xl flex items-center justify-center">
                <HelixLogo className="h-5 w-5" />
              </div>
              <span className="font-extrabold text-sm tracking-wider">HELIX</span>
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <Link href="/tasks/create" className="hover:text-foreground transition-colors">Create Task</Link>
              <Link href="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link>
              <Link href="/history" className="hover:text-foreground transition-colors">History</Link>
              <Link href="/settings" className="hover:text-foreground transition-colors">Settings</Link>
            </div>
          </div>
          <div className="mt-8 pt-4 border-t border-border/20 text-center">
            <p className="text-xs text-muted-foreground/50">
              © {new Date().getFullYear()} HELIX · Hybrid Execution &amp; Learning Intelligence eXperience
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
