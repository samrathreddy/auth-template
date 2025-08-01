import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
});

const originalSignOut = authClient.signOut;

// Enhanced signOut that also terminates our custom session tracking
const enhancedSignOut = async (options?: any) => {
  try {
    // First, terminate the session in our tracking system
    const response = await fetch("/api/sessions/terminate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.warn("Failed to terminate session in tracking system");
    }
  } catch (error) {
    console.warn("Error terminating session in tracking system:", error);
  }

  // Then perform the actual BetterAuth signOut
  return originalSignOut(options);
};

export const {
  signIn,
  signUp,
  useSession,
  getSession,
  signIn: { social: socialSignIn },
} = authClient;

// Export the enhanced signOut
export const signOut = enhancedSignOut;

// Type exports for client-side usage
export type { Session, User } from "@/types";
