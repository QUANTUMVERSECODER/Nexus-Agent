"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAuthStore } from "@/stores/authStore";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";

const PUBLIC_ROUTES = ["/", "/login", "/register"];

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (mounted) {
      setTimeout(() => setHydrated(true), 0);
    }
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (hydrated && !isAuthenticated && !PUBLIC_ROUTES.includes(pathname)) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, pathname, router]);

  const isPublicPage = PUBLIC_ROUTES.includes(pathname);

  // Landing page — render with Navbar
  if (isPublicPage && pathname === "/") {
    return (
      <div className="relative flex min-h-screen flex-col bg-background font-sans">
        <Navbar />
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    );
  }

  // Other public pages (login/register) — no layout
  if (isPublicPage) {
    return (
      <AnimatePresence mode="wait">
        <motion.div key={pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
          {children}
        </motion.div>
      </AnimatePresence>
    );
  }

  if (!hydrated) return null;
  if (!isAuthenticated) return null;

  return (
    <div className="relative flex min-h-screen flex-col bg-background font-sans">
      {/* Global keyboard shortcuts + command palette */}
      <KeyboardShortcuts />

      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 p-5 md:p-8 lg:p-10 overflow-x-hidden overflow-y-auto min-h-0">
          <div className="max-w-7xl mx-auto h-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="h-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
