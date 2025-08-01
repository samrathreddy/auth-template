import { useState, useCallback } from "react";

interface AuthMethodSuggestion {
  type: "sso" | "direct";
  message: string;
  action: string;
  provider: string | null;
}

interface AuthMethodResponse {
  success: boolean;
  email: string;
  hasAccount: boolean;
  preferredMethod: "Direct" | "SSO" | null;
  provider: string | null;
  suggestion: AuthMethodSuggestion | null;
}

export function useAuthMethodCheck() {
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheckedEmail, setLastCheckedEmail] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<AuthMethodSuggestion | null>(
    null
  );

  const checkAuthMethod = useCallback(
    async (email: string): Promise<AuthMethodResponse | null> => {
      if (!email || !email.includes("@")) {
        setSuggestion(null);
        return null;
      }

      // Don't check the same email repeatedly
      if (email === lastCheckedEmail) {
        return null;
      }

      setIsChecking(true);
      setLastCheckedEmail(email);

      try {
        const response = await fetch("/api/auth/check-method", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        });

        const data: AuthMethodResponse = await response.json();

        if (data.success) {
          setSuggestion(data.suggestion);
          console.log(`🔍 Auth method check for ${email}:`, data);
          return data;
        } else {
          console.error("Auth method check failed:", data);
          setSuggestion(null);
          return null;
        }
      } catch (error) {
        console.error("Error checking auth method:", error);
        setSuggestion(null);
        return null;
      } finally {
        setIsChecking(false);
      }
    },
    [lastCheckedEmail]
  );

  const clearSuggestion = useCallback(() => {
    setSuggestion(null);
    setLastCheckedEmail(null);
  }, []);

  return {
    checkAuthMethod,
    clearSuggestion,
    isChecking,
    suggestion,
    lastCheckedEmail,
  };
}
