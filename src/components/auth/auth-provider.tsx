"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import type { Session, User } from "@/types";

interface AuthContextType {
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isPro: boolean;
    isTrial: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { data: sessionData, isPending } = useSession();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setIsLoading(isPending);
    }, [isPending]);

    // Transform BetterAuth types to our extended types
    const user: User | null = sessionData?.user ? {
        ...sessionData.user as any,
        plan: "trial", // Default plan, will be updated from database
    } : null;

    const session: Session | null = sessionData?.session ? {
        ...sessionData.session as any,
        user: user!,
    } : null;

    const isAuthenticated = !!user && !!session;
    const userPlan = user?.plan || "trial";
    const isPro = userPlan === "pro";
    const isTrial = userPlan === "trial";

    const value: AuthContextType = {
        user,
        session,
        isLoading,
        isAuthenticated,
        isPro,
        isTrial,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}

export function useRequireAuth() {
    const auth = useAuth();

    useEffect(() => {
        if (!auth.isLoading && !auth.isAuthenticated) {
            // Redirect to sign in page
            window.location.href = "/auth/signin";
        }
    }, [auth.isLoading, auth.isAuthenticated]);

    return auth;
}

export function useRequirePro() {
    const auth = useRequireAuth();

    useEffect(() => {
        if (!auth.isLoading && auth.isAuthenticated && !auth.isPro) {
            // Redirect to upgrade page or show upgrade modal
            console.warn("Pro plan required for this feature");
        }
    }, [auth.isLoading, auth.isAuthenticated, auth.isPro]);

    return auth;
}