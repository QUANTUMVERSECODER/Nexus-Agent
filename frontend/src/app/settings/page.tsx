"use client";

import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, Bell, User, Key, Globe, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

export default function SettingsPage() {
    const { theme, setTheme } = useTheme();

    return (
        <div className="flex-1 space-y-6 max-w-5xl mx-auto w-full">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
                <p className="text-muted-foreground mt-2">
                    Manage your account settings and set platform preferences.
                </p>
            </div>

            <Separator />

            <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-3 rounded-xl mb-6">
                    <TabsTrigger value="general" className="rounded-lg">General</TabsTrigger>
                    <TabsTrigger value="notifications" className="rounded-lg">Notifications</TabsTrigger>
                    <TabsTrigger value="security" className="rounded-lg">Security</TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6">
                    <Card className="rounded-xl border shadow-sm">
                        <CardHeader>
                            <CardTitle>Profile Details</CardTitle>
                            <CardDescription>
                                Update your personal information and public avatar.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Display Name</Label>
                                <Input id="name" defaultValue="John Doe" className="max-w-md rounded-lg" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" type="email" defaultValue="john.doe@example.com" className="max-w-md rounded-lg" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="bio">Bio</Label>
                                <Input id="bio" defaultValue="AI Enthusiast and Automation Engineer" className="max-w-md rounded-lg" />
                            </div>
                        </CardContent>
                        <CardFooter className="border-t px-6 py-4">
                            <Button className="rounded-xl">Save Changes</Button>
                        </CardFooter>
                    </Card>

                    <Card className="rounded-xl border shadow-sm">
                        <CardHeader>
                            <CardTitle>Appearance</CardTitle>
                            <CardDescription>
                                Customize the theme and interface styling.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <Button
                                    variant={theme === "light" ? "default" : "outline"}
                                    className="rounded-xl justify-start flex-1"
                                    onClick={() => setTheme("light")}
                                >
                                    <Sun className="mr-2 h-4 w-4" /> Light
                                </Button>
                                <Button
                                    variant={theme === "dark" ? "default" : "outline"}
                                    className="rounded-xl justify-start flex-1"
                                    onClick={() => setTheme("dark")}
                                >
                                    <Moon className="mr-2 h-4 w-4" /> Dark
                                </Button>
                                <Button
                                    variant={theme === "system" ? "default" : "outline"}
                                    className="rounded-xl justify-start flex-1"
                                    onClick={() => setTheme("system")}
                                >
                                    <Monitor className="mr-2 h-4 w-4" /> System
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="notifications" className="space-y-6">
                    <Card className="rounded-xl border shadow-sm">
                        <CardHeader>
                            <CardTitle>Notification Preferences</CardTitle>
                            <CardDescription>
                                Choose what updates you want to receive.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <span className="font-medium">Task Completions</span>
                                    <span className="text-sm text-muted-foreground">Receive alerts when an agent finishes a task.</span>
                                </div>
                                <Switch defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <span className="font-medium">System Errors</span>
                                    <span className="text-sm text-muted-foreground">Be notified immediately if a workflow fails.</span>
                                </div>
                                <Switch defaultChecked />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between space-x-2">
                                <div className="flex flex-col space-y-1">
                                    <span className="font-medium">Weekly Reports</span>
                                    <span className="text-sm text-muted-foreground">A summary of agent performance and uptime.</span>
                                </div>
                                <Switch />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="security" className="space-y-6">
                    <Card className="rounded-xl border shadow-sm">
                        <CardHeader>
                            <CardTitle>Security Configuration</CardTitle>
                            <CardDescription>
                                Manage passwords and API keys.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-xl gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center">
                                        <Key className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="font-medium">Personal Access Token</p>
                                        <p className="text-sm text-muted-foreground">Used for the API and CLI integrations.</p>
                                    </div>
                                </div>
                                <Button variant="outline" className="rounded-xl">Regenerate</Button>
                            </div>

                            <div className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-xl gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center">
                                        <Globe className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="font-medium">Active Sessions</p>
                                        <p className="text-sm text-muted-foreground">Manage devices currently logged in.</p>
                                    </div>
                                </div>
                                <Button variant="outline" className="rounded-xl mt-0">View All</Button>
                            </div>
                        </CardContent>
                        <CardFooter className="border-t px-6 py-4 flex justify-between bg-destructive/5 rounded-b-xl border-destructive/10">
                            <div className="space-y-1">
                                <p className="font-medium text-destructive">Danger Zone</p>
                                <p className="text-sm text-muted-foreground">Permanently delete your account and all data.</p>
                            </div>
                            <Button variant="destructive" className="rounded-xl">Delete Account</Button>
                        </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
