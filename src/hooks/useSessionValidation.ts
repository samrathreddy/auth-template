import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export function useSessionValidation() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!session || isPending) return;

    // Check session validity every 10 seconds
    const checkSession = async () => {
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

    // Initial check
    checkSession();

    // Set up periodic validation
    const interval = setInterval(checkSession, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [session, isPending, router]);

  return {
    isValidating: isPending,
    session,
  };
}
