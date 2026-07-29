"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/stores/authStore";
import { Settings, LogOut, History, Plus, Crown, Zap, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

export function UserNav() {
  const router = useRouter();
  const { email, name, picture, logout } = useAuthStore();
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await api.get("/auth/me");
        if (res.data) {
          setIsPremium(Boolean(res.data.is_premium));
          setIsAdmin(Boolean(res.data.is_admin));
        }
      } catch {
        // Ignored
      }
    };
    fetchMe();

    const handleUpdate = () => fetchMe();
    window.addEventListener("user-updated", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    return () => {
      window.removeEventListener("user-updated", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
    };
  }, []);

  const handle = name || (email ? email.split("@")[0] : "Operator");
  const getInitials = (str: string) => {
    const parts = str.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return str.slice(0, 2).toUpperCase();
  };
  const initials = getInitials(handle);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="flex items-center gap-2">
      {/* Plan Status Badge in Navbar */}
      <button
        onClick={() => router.push("/premium")}
        className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold transition-all border shadow-sm ${
          isAdmin
            ? "bg-gradient-to-r from-purple-600/30 via-amber-500/30 to-purple-600/30 text-amber-300 border-amber-400/50 hover:border-amber-300 shadow-amber-500/10 animate-pulse"
            : isPremium
            ? "bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-400 border-amber-500/40 hover:border-amber-400"
            : "bg-muted/60 text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted"
        }`}
        title={isAdmin ? "HELIX Admin (Ultimate Platform Access)" : isPremium ? "PRO Plan Active (Unlimited)" : "Free Tier (Click to Upgrade)"}
      >
        {isAdmin ? (
          <>
            <ShieldCheck className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>ADMIN ULTIMATE</span>
          </>
        ) : isPremium ? (
          <>
            <Crown className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>PRO</span>
          </>
        ) : (
          <>
            <Zap className="h-3.5 w-3.5 text-muted-foreground" />
            <span>FREE</span>
          </>
        )}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger className="relative h-9 w-9 rounded-full hover:ring-2 hover:ring-primary/30 inline-flex items-center justify-center transition-all outline-none">
          <Avatar className="h-9 w-9">
            {picture && <AvatarImage src={picture} alt={handle} />}
            <AvatarFallback className={`font-black text-xs border-2 ${
              isAdmin
                ? "bg-purple-600/20 text-amber-300 border-amber-400/50"
                : isPremium
                ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                : "bg-primary/10 text-primary border-primary/20"
            }`}>
              {initials}
            </AvatarFallback>
          </Avatar>
          {isAdmin ? (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-purple-600 text-[9px] font-bold text-amber-300 ring-2 ring-background">
              ⚡
            </span>
          ) : isPremium && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-black ring-2 ring-background">
              👑
            </span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64 rounded-2xl border-2 border-primary/5 shadow-2xl p-2" align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal p-3">
              <div className="flex flex-col space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-black tracking-tight">{handle}</p>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    isAdmin
                      ? "bg-purple-600/20 text-amber-300 border border-amber-400/40"
                      : isPremium
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {isAdmin ? "⚡ ADMIN ULTIMATE" : isPremium ? "👑 PRO ACTIVE" : "FREE TIER"}
                  </span>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground opacity-60">
                  {email || "Not signed in"}
                </p>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem className="rounded-xl py-2.5 font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => router.push("/tasks/create")}>
              <Plus className="h-4 w-4 mr-3" /> New Mission
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl py-2.5 font-bold cursor-pointer focus:bg-amber-500/10 focus:text-amber-400" onClick={() => router.push("/premium")}>
              <Crown className="h-4 w-4 mr-3 text-amber-400" /> Pricing &amp; Plans
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl py-2.5 font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => router.push("/history")}>
              <History className="h-4 w-4 mr-3" /> Mission Archive
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl py-2.5 font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => router.push("/settings")}>
              <Settings className="h-4 w-4 mr-3" /> Configuration
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="rounded-xl py-2.5 font-bold cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-3" /> Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

