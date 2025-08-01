'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { signUp, authClient } from '@/lib/auth-client';
import { useGuestOnly } from '@/hooks/useAuthProtection';

export default function SignUpPage() {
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

    const handleSignUp = async (email: string, password: string, confirmPassword: string) => {
        setIsLoading(true);
        setError('');

        try {
            if (password !== confirmPassword) {
                throw new Error('Passwords do not match');
            }

            const result = await signUp.email({
                email,
                password,
                name: email.split('@')[0], // Use email prefix as default name
            });

            if (result.error) {
                throw new Error(result.error.message || 'Sign up failed');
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

            // Redirect to dashboard on successful sign up
            router.push('/dashboard');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred during sign up');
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

    const handleSignIn = () => {
        router.push('/sign-in');
    };

    return (
        <SignUpForm
            onSignUp={handleSignUp}
            onGoogleSignIn={handleGoogleSignIn}
            onSignIn={handleSignIn}
            isLoading={isLoading}
            error={error}
        />
    );
}