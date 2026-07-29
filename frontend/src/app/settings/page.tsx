"use client";

import { useEffect, useState, Suspense } from "react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import {
  Sun,
  Moon,
  Monitor,
  User,
  Key,
  Copy,
  Check,
  Trash2,
  LogOut,
  Zap,
  Globe,
  Search,
  CheckCircle,
  Activity,
  ShieldAlert,
  Palette,
  Loader2,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/authStore";
import api from "@/lib/api";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Types                                                                       */
/* ─────────────────────────────────────────────────────────────────────────── */
interface Task {
  id: number;
  goal: string;
  status: string;
  created_at: string;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Helpers                                                                     */
/* ─────────────────────────────────────────────────────────────────────────── */
function getInitials(email: string | null): string {
  if (!email) return "U";
  const name = email.split("@")[0];
  const parts = name.split(/[._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function maskApiKey(email: string | null): string {
  const seed = email ? btoa(email).replace(/[^a-z0-9]/gi, "").slice(0, 4) : "xxxx";
  return `sk-helix-${seed}...${seed.split("").reverse().join("")}`;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Animation variants                                                          */
/* ─────────────────────────────────────────────────────────────────────────── */
const fadeIn = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35 },
};

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Keyboard shortcut data                                                      */
/* ─────────────────────────────────────────────────────────────────────────── */
const shortcuts = [
  { keys: ["N"], action: "New Task", description: "Open the new task composer" },
  { keys: ["H"], action: "History", description: "Navigate to task history" },
  { keys: ["D"], action: "Dashboard", description: "Jump to the overview dashboard" },
  { keys: ["/"], action: "Focus search", description: "Focus the global search bar" },
  { keys: ["Esc"], action: "Close modals", description: "Dismiss any open dialog or sheet" },
  { keys: ["Ctrl", "Enter"], action: "Submit forms", description: "Submit the current form" },
];

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Page component                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */
export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { email, logout } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [deletingAll, setDeletingAll] = useState(false);
  const [copied, setCopied] = useState(false);
  const [displayName, setDisplayName] = useState(
    email ? email.split("@")[0] : "User"
  );
  const [isPremium, setIsPremium] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);

  /* ── Fetch user profile & tasks ── */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meRes, tasksRes] = await Promise.all([
          api.get("/auth/me").catch(() => null),
          api.get("/tasks/").catch(() => null),
        ]);
        if (meRes?.data) {
          setIsPremium(Boolean(meRes.data.is_premium));
        }
        if (tasksRes?.data && Array.isArray(tasksRes.data)) {
          setTasks(tasksRes.data);
        }
      } finally {
        setLoadingTasks(false);
      }
    };
    fetchData();
  }, []);

  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setRedeeming(true);
    try {
      const res = await api.post("/auth/redeem-coupon", { code: couponCode.trim() });
      if (res.data?.is_premium) {
        setIsPremium(true);
        toast.success("🎉 Coupon Redeemed! Premium Unlocked for FREE!");
        setCouponCode("");
        window.dispatchEvent(new Event("user-updated"));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Invalid coupon code");
    } finally {
      setRedeeming(false);
    }
  };

  /* ── Derived stats ── */
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const successRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const joinDatePlaceholder = "January 2025";
  const apiKey = maskApiKey(email);

  /* ── Copy API key ── */
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      toast.success("API key copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy – please copy manually");
    }
  };

  /* ── Delete all tasks ── */
  const handleDeleteAllTasks = async () => {
    if (tasks.length === 0) {
      toast.info("No tasks to delete");
      return;
    }
    const confirmed = confirm(
      `Are you sure you want to permanently delete all ${tasks.length} task(s)? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingAll(true);
    let deleted = 0;
    let failed = 0;

    for (const task of tasks) {
      try {
        await api.delete(`/tasks/${task.id}`);
        deleted++;
      } catch {
        failed++;
      }
    }

    setDeletingAll(false);
    setTasks([]);

    if (failed === 0) {
      toast.success(`All ${deleted} task(s) deleted successfully`);
    } else {
      toast.warning(`Deleted ${deleted} task(s), ${failed} could not be removed`);
    }
  };

  /* ── Logout ── */
  const handleLogout = () => {
    logout();
    router.push("/login");
    toast.success("Signed out successfully");
  };

  /* ── Save profile ── */
  const handleSaveProfile = () => {
    toast.success("Profile updated");
  };

  return (
    <div className="flex-1 space-y-8 pb-12">
      {/* ── Page header ── */}
      <div>
        <motion.h1
          {...fadeIn}
          className="text-3xl font-bold tracking-tight"
        >
          Settings
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-muted-foreground text-sm mt-1"
        >
          Manage your account, preferences, integrations, and more.
        </motion.p>
      </div>

      {/* ── Tabs ── */}
      <Tabs defaultValue={searchParams.get("tab") || "profile"} className="w-full">
        {/* Tab list — horizontally scrollable on mobile */}
        <div className="overflow-x-auto pb-0.5">
          <TabsList className="inline-flex w-auto min-w-full sm:min-w-0 gap-0 rounded-xl bg-muted/50 p-1 h-10">
            <TabsTrigger
              value="profile"
              className="flex items-center gap-1.5 px-4 text-sm rounded-lg whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5" />
              Profile
            </TabsTrigger>
            <TabsTrigger
              value="billing"
              className="flex items-center gap-1.5 px-4 text-sm rounded-lg whitespace-nowrap font-semibold bg-amber-500/10 text-amber-500 hover:text-amber-400 data-[state=active]:bg-amber-500 data-[state=active]:text-black"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              Billing &amp; Premium
              <span className="ml-1 px-1.5 py-0.2 text-[10px] font-extrabold uppercase rounded bg-amber-400 text-black">
                FREE PRO
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="appearance"
              className="flex items-center gap-1.5 px-4 text-sm rounded-lg whitespace-nowrap"
            >
              <Palette className="h-3.5 w-3.5" />
              Appearance
            </TabsTrigger>
            <TabsTrigger
              value="api"
              className="flex items-center gap-1.5 px-4 text-sm rounded-lg whitespace-nowrap"
            >
              <Key className="h-3.5 w-3.5" />
              API &amp; Integrations
            </TabsTrigger>
            <TabsTrigger
              value="danger"
              className="flex items-center gap-1.5 px-4 text-sm rounded-lg whitespace-nowrap text-destructive data-active:text-destructive"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Danger
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ================================================================ */}
        {/*  TAB 1 — Profile                                                  */}
        {/* ================================================================ */}
        <TabsContent value="profile" className="mt-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* Avatar + name card */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    Profile
                  </CardTitle>
                  <CardDescription>
                    Update your display name and view your account information.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Avatar row */}
                  <div className="flex items-center gap-5">
                    {/* Avatar */}
                    <div className="relative">
                      <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center shadow-lg ring-4 ring-primary/10">
                        <span className="text-2xl font-bold text-primary-foreground tracking-tight">
                          {getInitials(email)}
                        </span>
                      </div>
                      {/* Online dot */}
                      <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-background" />
                    </div>
                    <div>
                      <p className="text-lg font-semibold leading-tight">
                        {displayName}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {email}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                        <CheckCircle className="h-3 w-3" />
                        Active account
                      </span>
                    </div>
                  </div>

                  {/* Form fields */}
                  <div className="grid gap-4 max-w-md">
                    <div className="space-y-1.5">
                      <Label htmlFor="displayName" className="text-sm font-medium">
                        Display name
                      </Label>
                      <Input
                        id="displayName"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="h-10 rounded-lg"
                        placeholder="Your display name"
                      />
                      <p className="text-xs text-muted-foreground">
                        This is how you appear across the platform.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-sm font-medium">
                        Email address
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        defaultValue={email ?? ""}
                        readOnly
                        className="h-10 rounded-lg opacity-60 cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">
                        Email changes require re-authentication via support.
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    className="rounded-lg font-semibold h-9 px-5"
                    onClick={handleSaveProfile}
                  >
                    Save changes
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Account stats card */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    Account Stats
                  </CardTitle>
                  <CardDescription>
                    A snapshot of your activity on HELIX.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingTasks ? (
                    <div className="flex items-center gap-2 text-muted-foreground py-4">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">Loading stats…</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {[
                        {
                          label: "Total Tasks",
                          value: totalTasks,
                          sub: "all time",
                          accent: "text-sky-600 dark:text-sky-400",
                          bg: "bg-sky-500/10",
                        },
                        {
                          label: "Completed",
                          value: completedTasks,
                          sub: "successful",
                          accent: "text-emerald-600 dark:text-emerald-400",
                          bg: "bg-emerald-500/10",
                        },
                        {
                          label: "Success Rate",
                          value: `${successRate}%`,
                          sub: "overall",
                          accent: "text-violet-600 dark:text-violet-400",
                          bg: "bg-violet-500/10",
                        },
                        {
                          label: "Member Since",
                          value: joinDatePlaceholder,
                          sub: "joined",
                          accent: "text-amber-600 dark:text-amber-400",
                          bg: "bg-amber-500/10",
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className={`rounded-xl ${stat.bg} p-4 space-y-1`}
                        >
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            {stat.label}
                          </p>
                          <p className={`text-2xl font-bold tracking-tight ${stat.accent}`}>
                            {stat.value}
                          </p>
                          <p className="text-xs text-muted-foreground">{stat.sub}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </TabsContent>

        {/* ================================================================ */}
        {/*  TAB — Billing & Premium                                           */}
        {/* ================================================================ */}
        <TabsContent value="billing" className="mt-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* Current Plan Card */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60 overflow-hidden">
                <div className="bg-gradient-to-r from-amber-500/10 via-primary/10 to-purple-500/10 p-6 border-b border-border/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                        <Zap className="h-6 w-6 fill-amber-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-bold">
                            {isPremium ? "HELIX PRO / Unlimited Premium" : "Free Plan Account"}
                          </h3>
                          <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${isPremium ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" : "bg-muted text-muted-foreground"}`}>
                            {isPremium ? "PRO UNLOCKED" : "FREE TIER"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {isPremium
                            ? "Enjoy unlimited parallel agent queries with zero rate limits & priority execution."
                            : "Limited to 3 queries per 5-hour window. Redeem a coupon code below to upgrade!"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <CardContent className="p-6 space-y-6">
                  {/* Coupon Redemption Section */}
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-5 space-y-4">
                    <div>
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <Key className="h-4 w-4 text-primary" />
                        Redeem Promo or Secret Pass Key
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Have a promotional key or gift code? Enter it below to unlock feature access instantly.
                      </p>
                    </div>

                    <form onSubmit={handleRedeemCoupon} className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Input
                          placeholder="Enter promo code or pass key..."
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          className="h-10 rounded-lg text-sm font-mono tracking-wider"
                          disabled={redeeming || isPremium}
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={redeeming || !couponCode.trim() || isPremium}
                        className="h-10 rounded-lg px-5 font-semibold gap-2"
                      >
                        {redeeming ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying...</span>
                          </>
                        ) : isPremium ? (
                          <>
                            <Check className="h-4 w-4 text-emerald-400" />
                            <span>Already Premium</span>
                          </>
                        ) : (
                          <>
                            <Zap className="h-4 w-4" />
                            <span>Redeem Coupon</span>
                          </>
                        )}
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </TabsContent>

        {/* ================================================================ */}
        {/*  TAB 2 — Appearance                                               */}
        {/* ================================================================ */}
        <TabsContent value="appearance" className="mt-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* Theme switcher */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Palette className="h-4 w-4 text-muted-foreground" />
                    Theme
                  </CardTitle>
                  <CardDescription>
                    Select the interface theme. System will follow your OS preference.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3 max-w-xs">
                    {[
                      { value: "light", icon: Sun, label: "Light" },
                      { value: "dark", icon: Moon, label: "Dark" },
                      { value: "system", icon: Monitor, label: "System" },
                    ].map(({ value, icon: Icon, label }) => (
                      <button
                        key={value}
                        onClick={() => setTheme(value)}
                        className={[
                          "flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          theme === value
                            ? "bg-primary/10 border-primary/40 text-primary shadow-sm"
                            : "border-border/50 text-muted-foreground hover:bg-muted/40 hover:border-border hover:text-foreground",
                        ].join(" ")}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="text-xs font-semibold">{label}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Keyboard shortcuts */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <span className="text-muted-foreground font-mono text-sm">⌨</span>
                    Keyboard Shortcuts
                  </CardTitle>
                  <CardDescription>
                    Speed up your workflow with these built-in shortcuts.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg border border-border/50 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/40 border-b border-border/50">
                          <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground w-1/3">
                            Shortcut
                          </th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground w-1/4">
                            Action
                          </th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden sm:table-cell">
                            Description
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {shortcuts.map((s, i) => (
                          <tr
                            key={s.action}
                            className={[
                              "transition-colors hover:bg-muted/20",
                              i !== shortcuts.length - 1
                                ? "border-b border-border/40"
                                : "",
                            ].join(" ")}
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1 flex-wrap">
                                {s.keys.map((k, ki) => (
                                  <span key={ki} className="flex items-center gap-1">
                                    <kbd className="inline-flex items-center justify-center rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground shadow-sm border border-border/60">
                                      {k}
                                    </kbd>
                                    {ki < s.keys.length - 1 && (
                                      <span className="text-muted-foreground text-xs">+</span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium">{s.action}</span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs hidden sm:table-cell">
                              {s.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </TabsContent>

        {/* ================================================================ */}
        {/*  TAB 3 — API & Integrations                                       */}
        {/* ================================================================ */}
        <TabsContent value="api" className="mt-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* API Key card */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Key className="h-4 w-4 text-muted-foreground" />
                    Your API Key
                  </CardTitle>
                  <CardDescription>
                    Use this key to authenticate requests to the HELIX API. Keep it secret.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 max-w-lg">
                    <div className="flex-1 relative">
                      <Input
                        readOnly
                        value={apiKey}
                        className="h-10 rounded-lg font-mono text-sm pr-4 bg-muted/30 cursor-default"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopy}
                      className="h-10 px-4 rounded-lg gap-1.5 font-semibold shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Never share this key publicly. Rotate it immediately if you suspect it was compromised.
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            {/* Active integrations */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    Active Integrations
                  </CardTitle>
                  <CardDescription>
                    Services currently connected to your HELIX workspace.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      name: "Groq AI",
                      description: "Ultra-fast LLM inference powering all agent tasks",
                      status: "Connected",
                      statusColor: "text-emerald-600 dark:text-emerald-400",
                      dotColor: "bg-emerald-500",
                      icon: Zap,
                      iconColor: "text-violet-600 dark:text-violet-400",
                      iconBg: "bg-violet-500/10",
                      detail: "llama-3.3-70b-versatile • Latency ~120ms",
                    },
                    {
                      name: "DuckDuckGo Search",
                      description: "Privacy-first search engine for web browsing tasks",
                      status: "Active",
                      statusColor: "text-emerald-600 dark:text-emerald-400",
                      dotColor: "bg-emerald-500",
                      icon: Search,
                      iconColor: "text-orange-600 dark:text-orange-400",
                      iconBg: "bg-orange-500/10",
                      detail: "No rate limits • Anonymous queries",
                    },
                    {
                      name: "REST API",
                      description: "Access HELIX programmatically via HTTP",
                      status: "Enabled",
                      statusColor: "text-emerald-600 dark:text-emerald-400",
                      dotColor: "bg-emerald-500",
                      icon: Globe,
                      iconColor: "text-sky-600 dark:text-sky-400",
                      iconBg: "bg-sky-500/10",
                      detail: "v1 • OpenAPI 3.0 schema available",
                    },
                  ].map((integration) => {
                    const Icon = integration.icon;
                    return (
                      <div
                        key={integration.name}
                        className="flex items-center gap-4 p-4 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors"
                      >
                        {/* Icon */}
                        <div
                          className={`h-10 w-10 rounded-xl ${integration.iconBg} ${integration.iconColor} flex items-center justify-center shrink-0`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold">{integration.name}</p>
                            <div className="flex items-center gap-1">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${integration.dotColor} animate-pulse`}
                              />
                              <span className={`text-xs font-medium ${integration.statusColor}`}>
                                {integration.status}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {integration.description}
                          </p>
                          <p className="text-[11px] text-muted-foreground/70 mt-0.5 font-mono">
                            {integration.detail}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </TabsContent>

        {/* ================================================================ */}
        {/*  TAB 4 — Danger Zone                                              */}
        {/* ================================================================ */}
        <TabsContent value="danger" className="mt-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-4"
          >
            {/* Section header */}
            <motion.div variants={fadeUp}>
              <div className="flex items-center gap-2.5 p-4 rounded-xl bg-destructive/5 border border-destructive/20">
                <ShieldAlert className="h-5 w-5 text-destructive shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-destructive">Danger Zone</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Actions here are permanent and cannot be undone. Please proceed with caution.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Delete all tasks */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-destructive/25 bg-destructive/[0.02]">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-11 w-11 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Trash2 className="h-5 w-5 text-destructive" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">Delete all tasks</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                          Permanently remove all{" "}
                          {loadingTasks ? "…" : totalTasks}{" "}
                          task(s) from your account. Agent logs and results will be lost forever.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="rounded-lg font-semibold h-9 px-5 shrink-0 gap-2"
                      onClick={handleDeleteAllTasks}
                      disabled={deletingAll || loadingTasks || totalTasks === 0}
                    >
                      {deletingAll ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Deleting…
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete all tasks
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Logout */}
            <motion.div variants={fadeUp}>
              <Card className="rounded-xl border border-border/60">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-11 w-11 rounded-xl bg-muted/60 flex items-center justify-center shrink-0 mt-0.5">
                        <LogOut className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">Sign out</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                          End your current session and return to the login screen. Your data stays intact.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg font-semibold h-9 px-5 shrink-0 gap-2 border-border/60 hover:border-destructive/40 hover:text-destructive hover:bg-destructive/5 transition-colors"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
