import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { authConfig, validateConfig } from "./config";
import { SessionManager } from "./session";
import { UserService } from "./user-service";
import connectDB from "./mongodb";

// Validate configuration on import
validateConfig();

// Create MongoDB client for BetterAuth
const mongoClient = new MongoClient(authConfig.database.uri);

// Helper function to check if user has OAuth accounts
async function checkUserHasOAuthAccount(userId: string): Promise<boolean> {
  try {
    await connectDB();
    const db = mongoClient.db("RescoAI");
    const accountsCollection = db.collection("account");

    const oauthAccount = await accountsCollection.findOne({
      userId: userId,
      providerId: { $in: ["google", "github", "facebook"] }, // Add other OAuth providers as needed
    });

    console.log(`🔍 OAuth account check for user ${userId}:`, !!oauthAccount);
    return !!oauthAccount;
  } catch (error) {
    console.error("Error checking OAuth account:", error);
    return false;
  }
}

export const auth = betterAuth({
  database: mongodbAdapter(mongoClient.db("RescoAI")),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Set to true in production
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Removed individual callbacks - using universal hook instead
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      enabled: !!(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ),
      // Removed individual callback - using universal hook instead
    },
  },
  session: {
    expiresIn: authConfig.session.expiresIn,
    updateAge: authConfig.session.updateAge,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // 5 minutes
    },
  },
  secret: authConfig.secret,
  baseURL: authConfig.baseURL,
  trustedOrigins: [authConfig.baseURL],
  plugins: [],
  hooks: {
    after: [
      {
        matcher(context: any) {
          // Match ALL authentication events
          return true;
        },
        handler: async (ctx: any) => {
          console.log("🎯 Universal Auth Hook - Path:", ctx.path);
          console.log("🎯 Context keys:", Object.keys(ctx));
          console.log("🎯 Full context:", JSON.stringify(ctx, null, 2));

          try {
            // Only proceed if authentication was successful
            if (ctx.returned && ctx.returned.session && ctx.returned.user) {
              const session = ctx.returned.session as any;
              const user = ctx.returned.user as any;

              console.log("🔐 Authentication successful!");
              console.log("Path:", ctx.path);
              console.log("User ID:", user.id);
              console.log("User Email:", user.email);
              console.log("Session ID:", session.id);
              console.log("User object:", JSON.stringify(user, null, 2));

              // Determine login type based on multiple factors
              let loginType: "Direct" | "SSO" = "Direct";
              let provider: string | undefined = undefined;

              // Check multiple ways to detect OAuth login
              const pathBasedOAuth =
                ctx.path?.includes("google") ||
                ctx.path?.includes("social") ||
                ctx.path?.includes("oauth") ||
                ctx.path?.includes("callback");

              const bodyBasedOAuth = ctx.body?.provider === "google";

              const userBasedOAuth =
                user.accounts?.some(
                  (account: any) => account.providerId === "google"
                ) ||
                // Check if user has image from Google (common indicator)
                (user.image && user.image.includes("googleusercontent.com"));

              // Check database for OAuth accounts
              const hasOAuthAccount = await checkUserHasOAuthAccount(user.id);

              const isOAuthLogin =
                pathBasedOAuth ||
                bodyBasedOAuth ||
                userBasedOAuth ||
                hasOAuthAccount;

              if (isOAuthLogin) {
                loginType = "SSO";
                provider = "google";
                console.log("🔗 Detected Google OAuth login");
                console.log("Detection factors:", {
                  pathBasedOAuth,
                  bodyBasedOAuth,
                  userBasedOAuth,
                  hasOAuthAccount,
                });
              } else {
                console.log("📧 Detected email/password login");
              }

              // Create/update extended user with email and login type
              console.log(
                `📝 Creating extended user with login type: ${loginType}`
              );
              await UserService.getOrCreateExtendedUser(
                user.id,
                user.email,
                loginType
              );

              // Create session tracking
              await SessionManager.createSession(
                session.id,
                user.id,
                ctx.request,
                loginType,
                provider
              );

              console.log(
                `✅ Universal hook completed - Login type: ${loginType}`
              );
            }
          } catch (error) {
            console.error("❌ Universal auth hook error:", error);
          }
        },
      },
    ],
  },
});

// Initialize database connection for auth
export const initializeAuth = async () => {
  try {
    await mongoClient.connect();
    console.log("MongoDB client connected for authentication");
  } catch (error) {
    console.error(
      "Failed to connect MongoDB client for authentication:",
      error
    );
    throw error;
  }
};

// Export types from our custom types file
export type { User, Session } from "@/types";
