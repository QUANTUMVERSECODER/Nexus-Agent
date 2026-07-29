"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useCallback } from "react";
import { Menu, X, Plus, History, Settings, Sparkles, Signal, LayoutDashboard, Search, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

import { ThemeToggle } from "@/components/ThemeToggle";
import { UserNav } from "@/components/layout/UserNav";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { CommandPalette } from "@/components/CommandPalette";
import { HelixLogo } from "@/components/ui/HelixLogo";

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "New Task", url: "/tasks/create", icon: Plus },
  { title: "History", url: "/history", icon: History },
  { title: "Pricing & Premium", url: "/premium", icon: Zap },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const isLanding = pathname === "/";

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/85 backdrop-blur-md">
        <div className="container flex h-14 items-center px-4 sm:px-6 lg:px-8 max-w-none w-full">
          {/* Mobile menu button — only in authenticated views */}
          {!isLanding && isAuthenticated && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden mr-3 h-9 w-9 rounded-xl flex items-center justify-center hover:bg-muted/40 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}

          {/* Logo */}
          <div className="flex items-center mr-8">
            <Link href={isAuthenticated ? "/dashboard" : "/"} className="flex items-center space-x-2.5 group">
              <div className="h-8 w-8 bg-muted/40 border border-border/60 rounded-xl flex items-center justify-center group-hover:border-primary/50 transition-all shadow-sm">
                <HelixLogo className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-wider bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text">
                  HELIX
                </span>
              </div>
            </Link>
          </div>

          {/* Right side */}
          <div className="flex flex-1 items-center justify-end gap-1.5">
            {/* Cmd+K search trigger — only for authenticated users */}
            {isAuthenticated && (
              <button
                onClick={() => setPaletteOpen(true)}
                className="hidden md:flex items-center gap-2 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/50 transition-colors px-3 h-8 text-xs text-muted-foreground group"
              >
                <Search className="h-3 w-3" />
                <span>Search...</span>
                <kbd className="ml-2 hidden lg:inline-flex h-4 items-center px-1 rounded bg-background border border-border/60 font-mono text-[10px]">
                  ⌘K
                </kbd>
              </button>
            )}
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <div className="h-5 w-px bg-border mx-0.5" />
                <UserNav />
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" className="rounded-xl h-8 text-sm" onClick={() => router.push("/login")}>
                  Sign In
                </Button>
                <Button size="sm" className="rounded-xl h-8 text-sm font-semibold" onClick={() => router.push("/tasks/create")}>
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {mobileOpen && !isLanding && isAuthenticated && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
          <div
            className="relative w-64 h-full bg-background border-r border-border/60 p-4 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              href="/tasks/create"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center w-full rounded-xl gap-2 font-semibold text-sm bg-primary text-primary-foreground py-2.5"
            >
              <Sparkles className="h-4 w-4" /> New Task
            </Link>

            <nav className="flex-1 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 px-3 mb-2">
                Navigation
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.url);
                return (
                  <Link
                    key={item.url}
                    href={item.url}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors text-[13px]",
                      isActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    {item.title}
                  </Link>
                );
              })}
            </nav>

            <div className="rounded-xl border border-border/60 p-3">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium">All systems online</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Command palette — globally accessible from Navbar */}
      <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
