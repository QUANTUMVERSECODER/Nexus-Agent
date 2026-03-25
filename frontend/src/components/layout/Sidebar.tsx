"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  CheckSquare,
  History,
  Settings,
  Plus,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Tasks",
    url: "/tasks/create",
    icon: CheckSquare,
  },
  {
    title: "History",
    url: "/history",
    icon: History,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden border-r bg-muted/40 md:block w-64 h-[calc(100vh-4rem)] flex-shrink-0">
      <div className="flex h-full max-h-screen flex-col gap-2">
        {/* New Task Button */}
        <div className="px-4 pt-4">
          <Link href="/tasks/create">
            <Button className="w-full rounded-xl gap-2 font-medium">
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </Button>
          </Link>
        </div>

        <div className="flex-1 overflow-auto py-4">
          <nav className="grid items-start px-4 text-sm font-medium gap-1">
            {items.map((item, index) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.url);

              return (
                <motion.div
                  key={item.url}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                >
                  <Link
                    href={item.url}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all hover:text-primary",
                      isActive
                        ? "bg-primary text-primary-foreground hover:text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span>{item.title}</span>
                  </Link>
                </motion.div>
              );
            })}
          </nav>
        </div>

        {/* Nexus Agent Status */}
        <div className="px-4 pb-4">
          <div className="rounded-xl border bg-background p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium">Nexus Agent</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              All systems operational. Ready to execute tasks autonomously.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
