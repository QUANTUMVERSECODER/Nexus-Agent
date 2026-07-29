"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ThemeToggle() {
    const { setTheme } = useTheme();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="relative h-9 w-9 rounded-xl inline-flex items-center justify-center hover:bg-muted/50 transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
                <Sun className="h-[1.1rem] w-[1.1rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0 text-muted-foreground" />
                <Moon className="absolute h-[1.1rem] w-[1.1rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 text-muted-foreground" />
                <span className="sr-only">Toggle theme</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-2xl border-2 border-primary/5 shadow-2xl p-2 min-w-[140px]">
                <DropdownMenuItem className="rounded-xl font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => setTheme("light")}>
                    <Sun className="h-4 w-4 mr-3" /> Light
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-xl font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => setTheme("dark")}>
                    <Moon className="h-4 w-4 mr-3" /> Dark
                </DropdownMenuItem>
                <DropdownMenuItem className="rounded-xl font-bold cursor-pointer focus:bg-primary/10 focus:text-primary" onClick={() => setTheme("system")}>
                    <Sun className="h-4 w-4 mr-3 opacity-50" /> System
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
