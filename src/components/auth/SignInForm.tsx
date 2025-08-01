'use client';

import React, { useState, useEffect } from 'react';
import { AuthPage } from '@/components/ui/auth-page';
import { sampleTestimonials, heroImageSrc } from '@/lib/auth-data';
import { AuthMethodSuggestion } from './AuthMethodSuggestion';
import { useAuthMethodCheck } from '@/hooks/useAuthMethodCheck';

interface SignInFormProps {
    onSignIn?: (email: string, password: string, rememberMe: boolean) => Promise<void>;
    onGoogleSignIn?: () => Promise<void>;
    onResetPassword?: () => void;
    onCreateAccount?: () => void;
    isLoading?: boolean;
    error?: string;
}

export const SignInForm: React.FC<SignInFormProps> = ({
    onSignIn,
    onGoogleSignIn,
    onResetPassword,
    onCreateAccount,
    isLoading = false,
    error
}) => {
    const [email, setEmail] = useState('');
    const { checkAuthMethod, clearSuggestion, isChecking, suggestion } = useAuthMethodCheck();
    // Check auth method when email changes
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (email && email.includes('@')) {
                checkAuthMethod(email);
            }
        }, 1000); // Debounce for 1 second

        return () => clearTimeout(timeoutId);
    }, [email, checkAuthMethod]);

    const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const emailValue = formData.get('email') as string;
        const password = formData.get('password') as string;
        const rememberMe = formData.get('rememberMe') === 'on';

        if (onSignIn) {
            await onSignIn(emailValue, password, rememberMe);
        }
    };

    const handleGoogleSignIn = async () => {
        if (onGoogleSignIn) {
            await onGoogleSignIn();
        }
    };

    const handleSuggestionAccept = () => {
        if (suggestion?.type === 'sso') {
            handleGoogleSignIn();
        }
        // For 'direct' type, user can just continue with the form
        clearSuggestion();
    };

    const handleSuggestionDismiss = () => {
        clearSuggestion();
    };

    const signInFields = [
        {
            name: 'email',
            type: 'email',
            placeholder: 'Enter your email address',
            label: 'Email Address',
            required: true,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)
        },
        {
            name: 'password',
            type: 'password',
            placeholder: 'Enter your password',
            label: 'Password',
            required: true
        }
    ];

    const additionalContent = (
        <div className="space-y-4">
            {suggestion && (
                <AuthMethodSuggestion
                    suggestion={suggestion}
                    onAccept={handleSuggestionAccept}
                    onDismiss={handleSuggestionDismiss}
                    isLoading={isLoading}
                />
            )}
            <div className="animate-element animate-delay-500 flex items-center justify-between text-sm">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" name="rememberMe" className="custom-checkbox" />
                    <span className="text-foreground/90">Keep me signed in</span>
                </label>
                {/* <a href="#" onClick={(e) => { e.preventDefault(); onResetPassword?.(); }} className="hover:underline text-violet-400 transition-colors">Reset password</a> */}
            </div>
        </div>
    );

    return (
        <div className="bg-background text-foreground auth-page">
            {error && (
                <div className="fixed top-4 right-4 bg-destructive text-destructive-foreground px-4 py-2 rounded-lg z-50">
                    {error}
                </div>
            )}
            <AuthPage
                title={<span className="font-light text-foreground tracking-tighter">Welcome</span>}
                description="Access your account and continue your journey with us"
                heroImageSrc={heroImageSrc}
                testimonials={sampleTestimonials}
                fields={signInFields}
                submitButtonText="Sign In"
                loadingButtonText="Signing In..."
                onSubmit={handleSignIn}
                onGoogleSignIn={handleGoogleSignIn}
                bottomLink={{
                    text: "New to our platform?",
                    linkText: "Create Account",
                    onClick: onCreateAccount || (() => { })
                }}
                additionalContent={additionalContent}
                isLoading={isLoading}
            />
            {isLoading && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            )}
        </div>
    );
};