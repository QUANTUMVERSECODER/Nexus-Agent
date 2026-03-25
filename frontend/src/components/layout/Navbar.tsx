"use client";

import Link from "next/link";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserNav } from "@/components/layout/UserNav";

export function Navbar() {
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center flex-1 px-4 lg:px-8 max-w-none w-full">
                {/* Logo Layer */}
                <div className="mr-8 hidden md:flex">
                    <Link href="/" className="flex items-center space-x-2">
                        <span className="hidden font-bold sm:inline-block text-xl tracking-tight">
                            NexusAgent
                        </span>
                    </Link>
                </div>

                {/* Search Bar Layer */}
                <div className="flex flex-1 items-center space-x-2 justify-end md:justify-between">
                    <div className="w-full flex-1 md:w-auto md:flex-none max-w-sm">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Search tasks..."
                                className="w-full bg-background pl-9 md:w-[300px] lg:w-[400px] rounded-xl"
                            />
                        </div>
                    </div>

                    <div className="flex items-center space-x-4">
                        <ThemeToggle />
                        <UserNav />
                    </div>
                </div>
            </div>
        </header>
    );
}
