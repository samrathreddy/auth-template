"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Monitor, Smartphone, Tablet, MapPin, Clock, Shield, LogOut } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { signOut } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface SessionInfo {
    id: string;
    deviceInfo: string;
    deviceType: string;
    ipAddress: string;
    location: string;
    loginTimestamp: string;
    lastActivity: string;
    isCurrentSession: boolean;
    loginType: "Direct" | "SSO";
    provider?: string;
    isSuspicious: boolean;
    suspiciousReasons: string[];
}

export function SessionManager() {
    const [sessions, setSessions] = useState<SessionInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [terminating, setTerminating] = useState<string | null>(null);
    const { toast } = useToast();
    const router = useRouter();

    const fetchSessions = async () => {
        try {
            const response = await fetch("/api/sessions/list");
            const data = await response.json();

            if (data.success) {
                setSessions(data.sessions);
            } else {
                toast({
                    title: "Error",
                    description: "Failed to fetch sessions",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Error fetching sessions:", error);
            toast({
                title: "Error",
                description: "Failed to fetch sessions",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const terminateSession = async (sessionId: string) => {
        setTerminating(sessionId);
        try {
            const response = await fetch("/api/sessions/revoke", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ sessionId }),
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: "Session revoked successfully",
                });
                await fetchSessions(); // Refresh the list
            } else {
                toast({
                    title: "Error",
                    description: data.error || "Failed to revoke session",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Error revoking session:", error);
            toast({
                title: "Error",
                description: "Failed to revoke session",
                variant: "destructive",
            });
        } finally {
            setTerminating(null);
        }
    };

    const terminateAllSessions = async () => {
        setTerminating("all");
        try {
            const response = await fetch("/api/sessions/revoke-all", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ keepCurrentSession: true }),
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: data.message,
                });
                await fetchSessions(); // Refresh the list
            } else {
                toast({
                    title: "Error",
                    description: data.error || "Failed to revoke sessions",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Error revoking all sessions:", error);
            toast({
                title: "Error",
                description: "Failed to revoke sessions",
                variant: "destructive",
            });
        } finally {
            setTerminating(null);
        }
    };

    const fixLoginTypes = async () => {
        setTerminating("fix-types");
        try {
            const response = await fetch("/api/auth/fix-login-types", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: data.message,
                });
                await fetchSessions(); // Refresh the list
            } else {
                toast({
                    title: "Error",
                    description: data.error || "Failed to fix login types",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Error fixing login types:", error);
            toast({
                title: "Error",
                description: "Failed to fix login types",
                variant: "destructive",
            });
        } finally {
            setTerminating(null);
        }
    };

    const signOutAllDevices = async () => {
        setTerminating("signout-all");
        try {
            const response = await fetch("/api/sessions/revoke-all", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ keepCurrentSession: false }),
            });

            const data = await response.json();

            if (data.success) {
                toast({
                    title: "Success",
                    description: "All sessions have been invalidated. You will be signed out shortly.",
                });

                // Wait a moment for the invalidation to propagate
                setTimeout(async () => {
                    await signOut();
                    router.push('/sign-in');
                }, 2000);
            } else {
                toast({
                    title: "Error",
                    description: data.error || "Failed to sign out from all devices",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error("Error signing out from all devices:", error);
            toast({
                title: "Error",
                description: "Failed to sign out from all devices",
                variant: "destructive",
            });
        } finally {
            setTerminating(null);
        }
    };

    const getDeviceIcon = (deviceType: string) => {
        switch (deviceType.toLowerCase()) {
            case "mobile":
                return <Smartphone className="h-4 w-4" />;
            case "tablet":
                return <Tablet className="h-4 w-4" />;
            default:
                return <Monitor className="h-4 w-4" />;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString();
    };

    const getTimeSince = (dateString: string) => {
        const now = new Date();
        const date = new Date(dateString);
        const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

        if (diffInMinutes < 1) return "Just now";
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
        return `${Math.floor(diffInMinutes / 1440)}d ago`;
    };

    useEffect(() => {
        fetchSessions();

        // Set up periodic refresh every 30 seconds to keep the list current
        const interval = setInterval(() => {
            fetchSessions();
        }, 30000);

        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Active Sessions</CardTitle>
                    <CardDescription>Loading your active sessions...</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="animate-pulse space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-muted rounded-lg" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Shield className="h-5 w-5" />
                            Active Sessions
                        </CardTitle>
                        <CardDescription>
                            Manage your active sessions across all devices
                        </CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={terminateAllSessions}
                            disabled={terminating === "all"}
                        >
                            {terminating === "all" ? "Terminating..." : "End Other Sessions"}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={fixLoginTypes}
                            disabled={terminating === "fix-types"}
                        >
                            {terminating === "fix-types" ? "Fixing..." : "Fix Login Types"}
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={signOutAllDevices}
                            disabled={terminating === "signout-all"}
                        >
                            {terminating === "signout-all" ? "Signing Out..." : "Sign Out All Devices"}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {sessions.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                        No active sessions found
                    </p>
                ) : (
                    sessions.map((session, index) => (
                        <div key={session.id}>
                            <div className="flex items-start justify-between p-4 rounded-lg border bg-card">
                                <div className="flex items-start gap-3 flex-1">
                                    <div className="mt-1">
                                        {getDeviceIcon(session.deviceType)}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-medium">{session.deviceInfo}</span>
                                            {session.isCurrentSession && (
                                                <Badge variant="secondary" className="text-xs">
                                                    Current Session
                                                </Badge>
                                            )}
                                            {session.isSuspicious && (
                                                <Badge variant="destructive" className="text-xs">
                                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                                    Suspicious
                                                </Badge>
                                            )}
                                            <Badge variant="outline" className="text-xs">
                                                {session.loginType}
                                                {session.provider && ` (${session.provider})`}
                                            </Badge>
                                        </div>

                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                                <MapPin className="h-3 w-3" />
                                                {session.location}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                Last active {getTimeSince(session.lastActivity)}
                                            </div>
                                        </div>

                                        <div className="text-xs text-muted-foreground">
                                            IP: {session.ipAddress} • Signed in {formatDate(session.loginTimestamp)}
                                        </div>

                                        {session.isSuspicious && session.suspiciousReasons.length > 0 && (
                                            <div className="text-xs text-destructive">
                                                Security concerns: {session.suspiciousReasons.join(", ")}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {!session.isCurrentSession && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => terminateSession(session.id)}
                                        disabled={terminating === session.id}
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        {terminating === session.id ? "Revoking..." : "Revoke"}
                                    </Button>
                                )}
                            </div>
                            {index < sessions.length - 1 && <Separator className="my-4" />}
                        </div>
                    ))
                )}
            </CardContent>
        </Card>
    );
}