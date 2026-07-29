"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Plus, LayoutDashboard, History, Settings,
  Zap, FileText, BarChart3, ArrowRight, X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  icon: typeof Search;
  label: string;
  description?: string;
  action: () => void;
  category: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: CommandItem[] = [
    { id: "new-task", icon: Plus, label: "New Task", description: "Create a new AI research task", action: () => { router.push("/tasks/create"); onClose(); }, category: "Navigation" },
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard", description: "View overview and stats", action: () => { router.push("/dashboard"); onClose(); }, category: "Navigation" },
    { id: "history", icon: History, label: "Task History", description: "Browse all past tasks", action: () => { router.push("/history"); onClose(); }, category: "Navigation" },
    { id: "settings", icon: Settings, label: "Settings", description: "Manage account and preferences", action: () => { router.push("/settings"); onClose(); }, category: "Navigation" },
  ];

  const filtered = query
    ? commands.filter(
        (c) =>
          c.label.toLowerCase().includes(query.toLowerCase()) ||
          c.description?.toLowerCase().includes(query.toLowerCase())
      )
    : commands;

  const grouped = filtered.reduce<Record<string, CommandItem[]>>((acc, cmd) => {
    if (!acc[cmd.category]) acc[cmd.category] = [];
    acc[cmd.category].push(cmd);
    return acc;
  }, {});

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") { onClose(); return; }
      if (e.key === "ArrowDown") { setActiveIndex((i) => Math.min(i + 1, filtered.length - 1)); e.preventDefault(); }
      if (e.key === "ArrowUp") { setActiveIndex((i) => Math.max(i - 1, 0)); e.preventDefault(); }
      if (e.key === "Enter" && filtered[activeIndex]) { filtered[activeIndex].action(); }
    },
    [isOpen, filtered, activeIndex, onClose]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 z-50 w-full max-w-lg mx-4"
          >
            <div className="rounded-2xl border border-border/60 bg-popover shadow-2xl shadow-black/20 overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
                <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <input
                  ref={inputRef}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                  placeholder="Search commands..."
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
                />
                {query && (
                  <button onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex h-5 items-center px-1.5 rounded bg-muted text-[10px] font-mono text-muted-foreground">
                  esc
                </kbd>
              </div>

              {/* Commands */}
              <div className="py-2 max-h-[340px] overflow-auto">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Search className="h-8 w-8 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">No commands found</p>
                  </div>
                ) : (
                  Object.entries(grouped).map(([category, items]) => {
                    const globalStart = filtered.indexOf(items[0]);
                    return (
                      <div key={category}>
                        <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
                          {category}
                        </p>
                        {items.map((cmd, localIdx) => {
                          const globalIdx = globalStart + localIdx;
                          const Icon = cmd.icon;
                          const isActive = globalIdx === activeIndex;
                          return (
                            <button
                              key={cmd.id}
                              onClick={cmd.action}
                              onMouseEnter={() => setActiveIndex(globalIdx)}
                              className={cn(
                                "w-full flex items-center gap-3 px-4 py-2.5 transition-colors text-left",
                                isActive ? "bg-primary/8 text-foreground" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              <div className={cn(
                                "h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                                isActive ? "bg-primary/10 text-primary" : "bg-muted/50"
                              )}>
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium">{cmd.label}</p>
                                {cmd.description && (
                                  <p className="text-xs text-muted-foreground/70 truncate">{cmd.description}</p>
                                )}
                              </div>
                              {isActive && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center gap-4 px-4 py-2.5 border-t border-border/40 bg-muted/20">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">↑↓</kbd> navigate
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">↵</kbd> select
                </div>
                <div className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <kbd className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">esc</kbd> close
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
