import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { SessionManager } from "./session";
import { UserService } from "./user-service";

// Helper function to check if user has OAuth accounts
async function checkUserHasOAuthAccount(userId: string): Promise<boolean> {
  try {
    const { MongoClient } = await import("mongodb");
    const mongoClient = new MongoClient(process.env.DATABASE_URL!);
    await mongoClient.connect();
    const db = mongoClient.db("RescoAI");
    const accountsCollection = db.collection("account");

    const oauthAccount = await accountsCollection.findOne({
      userId: userId,
      providerId: { $in: ["google", "github", "facebook"] },
    });

    await mongoClient.close();
    console.log(
      `🔍 Middleware OAuth account check for user ${userId}:`,
      !!oauthAccount
    );
    return !!oauthAccount;
  } catch (error) {
    console.error("Error checking OAuth account in middleware:", error);
    return false;
  }
}

export async function createSessionMiddleware(
  request: NextRequest,
  response: NextResponse
) {
  try {
    // Check if this is an auth-related request
    const url = new URL(request.url);
    const isAuthRequest = url.pathname.startsWith("/api/auth/");

    if (!isAuthRequest) {
      return response;
    }

    console.log("🔍 Auth middleware checking:", url.pathname);

    // Check if user just signed in by looking for session
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (session) {
      const sessionData = session.session as any;
      const userData = session.user as any;

      console.log(
        "🔍 Found active session:",
        sessionData?.id,
        "for user:",
        userData?.id
      );

      // Check if we already have this session tracked
      const existingSession = await SessionManager.getSessionById(
        sessionData.id
      );

      if (!existingSession) {
        console.log("🆕 New session detected, creating tracking...");

        // Enhanced login type detection (same logic as auth hook)
        let loginType: "Direct" | "SSO" = "Direct";
        let provider: string | undefined = undefined;

        // Check multiple ways to detect OAuth login
        const pathBasedOAuth =
          url.pathname.includes("google") ||
          url.pathname.includes("social") ||
          url.pathname.includes("oauth") ||
          url.pathname.includes("callback");

        const userBasedOAuth =
          userData.accounts?.some(
            (account: any) => account.providerId === "google"
          ) ||
          // Check if user has image from Google (common indicator)
          (userData.image && userData.image.includes("googleusercontent.com"));

        // Check database for OAuth accounts
        const hasOAuthAccount = await checkUserHasOAuthAccount(userData.id);

        const isOAuthLogin =
          pathBasedOAuth || userBasedOAuth || hasOAuthAccount;

        if (isOAuthLogin) {
          loginType = "SSO";
          provider = "google";
          console.log("🔗 Middleware detected Google OAuth login");
          console.log("Detection factors:", {
            pathBasedOAuth,
            userBasedOAuth,
            hasOAuthAccount,
          });
        } else {
          console.log("📧 Middleware detected email/password login");
        }

        // Create session tracking
        await SessionManager.createSession(
          sessionData.id,
          userData.id,
          request,
          loginType,
          provider
        );

        // Create/update extended user with email and login type
        console.log(
          `📝 Middleware: Creating/updating extended user with loginType: ${loginType}...`
        );
        await UserService.getOrCreateExtendedUser(
          userData.id,
          userData.email,
          loginType
        );

        console.log("✅ Session tracking created via middleware");
      }
    }

    return response;
  } catch (error) {
    console.error("❌ Auth session middleware error:", error);
    return response; // Don't break the request flow
  }
}
