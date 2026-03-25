"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Settings2, Sparkles, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import api from "@/lib/api";

export default function CreateTaskPage() {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await api.post("/tasks", { goal: goal.trim() });
      const taskId = res.data.id;
      router.push(`/tasks/${taskId}`);
    } catch (err: any) {
      const message =
        err.response?.data?.detail || "Failed to create task. Please try again.";
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex max-w-4xl mx-auto w-full pt-10">
      <div className="w-full space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Create a Task</h2>
          <p className="text-muted-foreground">
            Describe what you need Nexus Agent to accomplish.
          </p>
        </div>

        <Card className="rounded-xl border shadow-sm">
          <form onSubmit={handleSubmit}>
            <CardHeader>
              <CardTitle className="text-lg">Agent Instructions</CardTitle>
              <CardDescription>
                Provide clear, detailed instructions for optimal results.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive"
                >
                  {error}
                </motion.div>
              )}
              <div className="space-y-2">
                <Textarea
                  placeholder='e.g., "Find the cheapest gaming laptop under $1200 on Amazon and BestBuy, compare their specs, and write a summary report."'
                  className="min-h-[150px] resize-none text-base p-4 rounded-xl"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Switch
                  id="advanced"
                  checked={advancedOpen}
                  onCheckedChange={setAdvancedOpen}
                  disabled={isSubmitting}
                />
                <Label
                  htmlFor="advanced"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Settings2 className="h-4 w-4 text-muted-foreground" />
                  Advanced Settings
                </Label>
              </div>

              <AnimatePresence>
                {advancedOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 bg-muted/40 rounded-xl border mt-4 text-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Require Data Approval</Label>
                          <p className="text-xs text-muted-foreground">
                            Ask before extracting sensitive data
                          </p>
                        </div>
                        <Switch defaultChecked disabled={isSubmitting} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Deep Search</Label>
                          <p className="text-xs text-muted-foreground">
                            Enable recursive link discovery
                          </p>
                        </div>
                        <Switch disabled={isSubmitting} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
            <CardFooter className="flex justify-between border-t px-6 py-4">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setGoal("")}
                disabled={isSubmitting || !goal}
              >
                Clear
              </Button>
              <Button
                type="submit"
                disabled={!goal.trim() || isSubmitting}
                className="rounded-xl inline-flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Initializing Agent...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Deploy Nexus Agent</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
