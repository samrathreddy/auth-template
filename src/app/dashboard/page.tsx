'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { OnboardingDialog } from '@/components/ui/onboarding-dialog';
import { SessionManager } from '@/components/auth/SessionManager';
import { Upload, FileText, BarChart3, Shield, Settings, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth-client';
import { useAuthProtection } from '@/hooks/useAuthProtection';
import { useSession } from '@/lib/auth-client';

export default function DashboardPage() {
    const [showSessionManager, setShowSessionManager] = useState(false);
    const [showWelcomeCard, setShowWelcomeCard] = useState(false);
    const [userPlan, setUserPlan] = useState<'trial' | 'pro'>('trial');
    const [usageStats, setUsageStats] = useState({ uploads: 0, aiEdits: 0 });
    const router = useRouter();
    const { isAuthenticated, isLoading } = useAuthProtection();
    const { data: session } = useSession();

    // Check if user should see welcome card
    useEffect(() => {
        const checkWelcomeCardStatus = async () => {
            if (!session?.user) return;

            try {
                const response = await fetch('/api/user/profile');
                const data = await response.json();

                if (data.success) {
                    const { extendedUser, usageLimits } = data;

                    // Show welcome card if user hasn't seen it yet and is on trial plan
                    if (!extendedUser.welcomeCardShown && extendedUser.plan === 'trial') {
                        setShowWelcomeCard(true);
                    }

                    setUserPlan(extendedUser.plan);
                    setUsageStats({
                        uploads: usageLimits.uploads.current,
                        aiEdits: usageLimits.aiEdits.current
                    });
                }
            } catch (error) {
                console.error('Error checking welcome card status:', error);
            }
        };

        checkWelcomeCardStatus();
    }, [session]);

    const handleOnboardingComplete = async () => {
        console.log('Onboarding completed');

        try {
            // Mark welcome card as shown
            await fetch('/api/user/mark-welcome-shown', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            setShowWelcomeCard(false);
        } catch (error) {
            console.error('Error marking welcome card as shown:', error);
        }
    };

    const handleSignOut = async () => {
        try {
            console.log('🚪 Signing out...');
            await signOut();
            router.push('/sign-in');
        } catch (error) {
            console.error('Sign out error:', error);
        }
    };

    // Show loading state while checking authentication
    if (isLoading) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    // Don't render dashboard if not authenticated (should redirect above, but safety check)
    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="min-h-screen bg-background text-foreground p-8">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
                        <p className="text-muted-foreground">
                            Welcome to your Resume AI Editor dashboard. Transform your resume with AI-powered optimization.
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowSessionManager(!showSessionManager)}
                        >
                            <Shield className="w-4 h-4 mr-2" />
                            {showSessionManager ? 'Hide Sessions' : 'Manage Sessions'}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSignOut}
                        >
                            <LogOut className="w-4 h-4 mr-2" />
                            Sign Out
                        </Button>
                        <OnboardingDialog
                            triggerText="Show Onboarding"
                            onComplete={handleOnboardingComplete}
                        />
                    </div>
                </div>

                {/* Auto-show welcome card for new users */}
                {showWelcomeCard && (
                    <OnboardingDialog
                        triggerText=""
                        onComplete={handleOnboardingComplete}
                        autoOpen={true}
                    />
                )}

                {showSessionManager && (
                    <div className="mb-8">
                        <SessionManager />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="p-6 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                <Upload className="w-5 h-5 text-blue-400" />
                            </div>
                            <h2 className="text-xl font-semibold">Upload Resume</h2>
                        </div>
                        <p className="text-muted-foreground">Upload your resume to get started with AI optimization.</p>
                    </div>

                    <div className="p-6 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                                <FileText className="w-5 h-5 text-green-400" />
                            </div>
                            <h2 className="text-xl font-semibold">Recent Resumes</h2>
                        </div>
                        <p className="text-muted-foreground">View and edit your recently uploaded resumes.</p>
                    </div>

                    <div className="p-6 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                                <BarChart3 className="w-5 h-5 text-violet-400" />
                            </div>
                            <h2 className="text-xl font-semibold">Usage Stats</h2>
                        </div>
                        <p className="text-muted-foreground">Track your monthly usage and limits.</p>
                    </div>

                    <div className="p-6 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                                <Shield className="w-5 h-5 text-orange-400" />
                            </div>
                            <h2 className="text-xl font-semibold">Security</h2>
                        </div>
                        <p className="text-muted-foreground">Manage your active sessions and security settings.</p>
                    </div>

                    <div className="p-6 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-gray-500/20 flex items-center justify-center">
                                <Settings className="w-5 h-5 text-gray-400" />
                            </div>
                            <h2 className="text-xl font-semibold">Settings</h2>
                        </div>
                        <p className="text-muted-foreground">Configure your account and preferences.</p>
                    </div>
                </div>

                {userPlan === 'trial' && (
                    <div className="mt-12 p-6 rounded-lg border border-border bg-gradient-to-br from-violet-500/10 to-blue-500/10">
                        <h3 className="text-lg font-semibold mb-2">Trial Plan Active</h3>
                        <p className="text-muted-foreground mb-4">
                            You have {3 - usageStats.uploads} resume uploads and {10 - usageStats.aiEdits} AI edits remaining this month.
                        </p>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                    <span>Uploads</span>
                                    <span>{usageStats.uploads}/3</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                    <div
                                        className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${(usageStats.uploads / 3) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                    <span>AI Edits</span>
                                    <span>{usageStats.aiEdits}/10</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                    <div
                                        className="bg-green-500 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${(usageStats.aiEdits / 10) * 100}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}