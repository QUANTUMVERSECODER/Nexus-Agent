"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
      <div className="space-y-6 max-w-sm">
        <div className="text-7xl font-bold tracking-tighter text-muted-foreground/20">404</div>
        <div>
          <h1 className="text-xl font-bold tracking-tight mb-1">Page not found</h1>
          <p className="text-sm text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/" />} variant="outline" size="sm" className="rounded-lg gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" /> Go home
        </Button>
      </div>
    </div>
  );
}
