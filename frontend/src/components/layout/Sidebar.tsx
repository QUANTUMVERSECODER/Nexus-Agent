"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, History, Settings, Plus, Activity, Zap,
} from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "New Task", url: "/tasks/create", icon: Plus },
  { title: "History", url: "/history", icon: History },
  { title: "Pricing & Premium", url: "/premium", icon: Zap },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden border-r border-border/50 md:flex flex-col w-56 h-[calc(100vh-3.5rem)] flex-shrink-0 bg-sidebar">
      <div className="flex h-full max-h-screen flex-col gap-6 py-5">
        {/* New Task CTA */}
        <div className="px-3">
          <Link
            href="/tasks/create"
            className="flex items-center justify-center w-full rounded-xl gap-2 font-semibold text-sm bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] transition-all py-2.5 shadow-sm shadow-primary/20"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>New Task</span>
          </Link>
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-auto px-2">
          <nav className="grid items-start gap-0.5 text-sm">
            {items.map((item, index) => {
              const Icon = item.icon;
              const isActive =
                item.url === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.url);

              return (
                <motion.div
                  key={item.url}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.04 }}
                >
                  <Link
                    href={item.url}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all",
                      isActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-primary" : "")} />
                    <span className="text-[13px]">{item.title}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeIndicator"
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
                      />
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </nav>
        </div>

        {/* Status Footer */}
        <div className="px-3 space-y-2">
          <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold text-sidebar-foreground/70">All systems online</span>
              </div>
              <Activity className="h-3 w-3 text-emerald-500" />
            </div>
          </div>

          {/* Cmd+K hint */}
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] text-sidebar-foreground/30">Command palette</span>
            <div className="flex gap-0.5">
              <kbd className="px-1 py-0.5 rounded bg-sidebar-accent text-[9px] font-mono text-sidebar-foreground/40 border border-sidebar-border">⌘</kbd>
              <kbd className="px-1 py-0.5 rounded bg-sidebar-accent text-[9px] font-mono text-sidebar-foreground/40 border border-sidebar-border">K</kbd>
            </div>
          </div>

          <p className="text-center text-[10px] text-sidebar-foreground/30 font-medium">
            HELIX v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
