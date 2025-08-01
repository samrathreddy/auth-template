import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export function useAuthProtection() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session) {
      console.log("🔒 No session found, redirecting to sign-in");
      router.push("/sign-in");
    }
  }, [session, isPending, router]);

  // Session validation effect
  useEffect(() => {
    if (!session || isPending) return;

    // Check session validity periodically
    const validateSession = async () => {
      try {
        const response = await fetch("/api/sessions/validate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!data.valid) {
          console.log("🚫 Session invalidated, signing out...");
          await signOut();
          router.push("/sign-in");
        }
      } catch (error) {
        console.error("Error validating session:", error);
      }
    };

    // Initial validation
    validateSession();

    // Set up periodic validation every 15 seconds
    const interval = setInterval(validateSession, 15000);

    return () => clearInterval(interval);
  }, [session, isPending, router]);

  return {
    isAuthenticated: !!session,
    isLoading: isPending,
    session,
  };
}

export function useGuestOnly() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && session) {
      console.log(
        "🔄 Authenticated user accessing auth page, redirecting to dashboard"
      );
      router.push("/dashboard");
    }
  }, [session, isPending, router]);

  return {
    isGuest: !session,
    isLoading: isPending,
  };
}
