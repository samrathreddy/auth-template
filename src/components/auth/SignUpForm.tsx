'use client';

import React, { useState, useEffect } from 'react';
import { AuthPage } from '@/components/ui/auth-page';
import { sampleTestimonials, heroImageSrc } from '@/lib/auth-data';
import { AuthMethodSuggestion } from './AuthMethodSuggestion';
import { useAuthMethodCheck } from '@/hooks/useAuthMethodCheck';

interface SignUpFormProps {
    onSignUp?: (email: string, password: string, confirmPassword: string) => Promise<void>;
    onGoogleSignIn?: () => Promise<void>;
    onSignIn?: () => void;
    isLoading?: boolean;
    error?: string;
}

export const SignUpForm: React.FC<SignUpFormProps> = ({
    onSignUp,
    onGoogleSignIn,
    onSignIn,
    isLoading = false,
    error
}) => {
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
    const [email, setEmail] = useState('');
    const { checkAuthMethod, clearSuggestion, isChecking, suggestion } = useAuthMethodCheck();

    const validateForm = (email: string, password: string, confirmPassword: string) => {
        const errors: Record<string, string> = {};

        if (!email) {
            errors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(email)) {
            errors.email = 'Email is invalid';
        }

        if (!password) {
            errors.password = 'Password is required';
        } else if (password.length < 8) {
            errors.password = 'Password must be at least 8 characters';
        }

        if (!confirmPassword) {
            errors.confirmPassword = 'Please confirm your password';
        } else if (password !== confirmPassword) {
            errors.confirmPassword = 'Passwords do not match';
        }

        return errors;
    };

    const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;
        const confirmPassword = formData.get('confirmPassword') as string;

        const errors = validateForm(email, password, confirmPassword);
        setValidationErrors(errors);

        if (Object.keys(errors).length === 0 && onSignUp) {
            await onSignUp(email, password, confirmPassword);
        }
    };

    // Check auth method when email changes
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (email && email.includes('@')) {
                checkAuthMethod(email);
            }
        }, 1000); // Debounce for 1 second

        return () => clearTimeout(timeoutId);
    }, [email, checkAuthMethod]);

    const handleGoogleSignIn = async () => {
        if (onGoogleSignIn) {
            await onGoogleSignIn();
        }
    };

    const handleSuggestionAccept = () => {
        if (suggestion?.type === 'sso') {
            handleGoogleSignIn();
        } else if (suggestion?.type === 'direct') {
            // Redirect to sign-in page
            if (onSignIn) {
                onSignIn();
            }
        }
        clearSuggestion();
    };

    const handleSuggestionDismiss = () => {
        clearSuggestion();
    };

    const signUpFields = [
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
        },
        {
            name: 'confirmPassword',
            type: 'password',
            placeholder: 'Confirm your password',
            label: 'Confirm Password',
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
            <div className="animate-element animate-delay-600 flex items-center justify-between text-sm">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" name="agreeToTerms" className="custom-checkbox" required />
                    <span className="text-foreground/90">I agree to Terms & Privacy</span>
                </label>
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
                title={<span className="font-light text-foreground tracking-tighter">Create Account</span>}
                description="Access your account and continue your journey with us"
                heroImageSrc={heroImageSrc}
                testimonials={sampleTestimonials}
                fields={signUpFields}
                submitButtonText="Create Account"
                loadingButtonText="Creating Account..."
                onSubmit={handleSignUp}
                onGoogleSignIn={handleGoogleSignIn}
                bottomLink={{
                    text: "Already have an account?",
                    linkText: "Sign In",
                    onClick: onSignIn || (() => { })
                }}
                additionalContent={additionalContent}
                isLoading={isLoading}
                validationErrors={validationErrors}
            />
            {isLoading && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            )}
        </div>
    );
};