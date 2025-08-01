"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowRight } from 'lucide-react';

interface AuthMethodSuggestion {
    type: 'sso' | 'direct';
    message: string;
    action: string;
    provider: string | null;
}

interface AuthMethodSuggestionProps {
    suggestion: AuthMethodSuggestion;
    onAccept: () => void;
    onDismiss: () => void;
    isLoading?: boolean;
}

export function AuthMethodSuggestion({
    suggestion,
    onAccept,
    onDismiss,
    isLoading = false
}: AuthMethodSuggestionProps) {
    return (
        <div className="animate-element animate-delay-300 p-4 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30">
            <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <p className="text-sm text-blue-800 dark:text-blue-200 mb-3">
                        {suggestion.message}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button
                            onClick={onAccept}
                            disabled={isLoading}
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            {isLoading ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                            ) : (
                                <ArrowRight className="h-4 w-4 mr-2" />
                            )}
                            {suggestion.action}
                        </Button>
                        <Button
                            onClick={onDismiss}
                            disabled={isLoading}
                            variant="ghost"
                            size="sm"
                            className="text-blue-700 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200"
                        >
                            Continue with current method
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}