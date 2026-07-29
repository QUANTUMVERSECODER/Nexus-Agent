"use client";

import { useEffect, useCallback, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { CommandPalette } from "@/components/CommandPalette";

/**
 * Global keyboard shortcut handler + command palette trigger.
 * Mount this once inside DashboardLayout.
 *
 * Shortcuts:
 *   Cmd/Ctrl+K  → open command palette
 *   N           → /tasks/create  (when not in input)
 *   H           → /history
 *   D           → /dashboard
 */
export function KeyboardShortcuts() {
  const router = useRouter();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const isInputFocused = () => {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || (el as HTMLElement).isContentEditable;
  };

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      // Cmd/Ctrl + K → command palette
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }

      // Ignore when typing
      if (isInputFocused() || e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "n":
        case "N":
          e.preventDefault();
          router.push("/tasks/create");
          break;
        case "h":
        case "H":
          e.preventDefault();
          router.push("/history");
          break;
        case "d":
        case "D":
          e.preventDefault();
          router.push("/dashboard");
          break;
        case "Escape":
          setPaletteOpen(false);
          break;
      }
    },
    [router]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  return (
    <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
  );
}
