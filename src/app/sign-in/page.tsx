'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SignInForm } from '@/components/auth/SignInForm';
import { signIn, authClient } from '@/lib/auth-client';
import { useGuestOnly } from '@/hooks/useAuthProtection';

export default function SignInPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string>('');
    const router = useRouter();
    const { isGuest, isLoading: authLoading } = useGuestOnly();

    // Show loading while checking authentication
    if (authLoading) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        );
    }

    // Don't render if user is authenticated (will redirect)
    if (!isGuest) {
        return null;
    }

    const handleSignIn = async (email: string, password: string, rememberMe: boolean) => {
        setIsLoading(true);
        setError('');

        try {
            const result = await signIn.email({
                email,
                password,
            });

            if (result.error) {
                throw new Error(result.error.message || 'Sign in failed');
            }

            // Session tracking should be handled automatically by BetterAuth hooks
            // But let's add a fallback to ensure it's created
            try {
                await fetch('/api/sessions/check-and-create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        loginType: 'Direct',
                    }),
                });
                console.log("✅ Session tracking verified/created");
            } catch (sessionError) {
                console.error("⚠️ Session tracking fallback failed:", sessionError);
                // Don't block the user flow
            }

            // Redirect to dashboard on successful sign in
            router.push('/dashboard');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred during sign in');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setIsLoading(true);
        setError('');

        try {
            const result = await authClient.signIn.social({
                provider: 'google',
                callbackURL: '/dashboard',
            });

            if (result.error) {
                throw new Error(result.error.message || 'Google sign in failed');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to initiate Google sign in');
            setIsLoading(false);
        }
    };

    const handleResetPassword = () => {
        router.push('/reset-password');
    };

    const handleCreateAccount = () => {
        router.push('/sign-up');
    };

    return (
        <SignInForm
            onSignIn={handleSignIn}
            onGoogleSignIn={handleGoogleSignIn}
            onResetPassword={handleResetPassword}
            onCreateAccount={handleCreateAccount}
            isLoading={isLoading}
            error={error}
        />
    );
}