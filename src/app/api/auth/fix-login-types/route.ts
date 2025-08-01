import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { UserService } from "@/lib/user-service";
import connectDB from "@/lib/mongodb";
import { MongoClient } from "mongodb";

// Helper function to check if user has OAuth accounts
async function checkUserHasOAuthAccount(userId: string): Promise<boolean> {
  try {
    const mongoClient = new MongoClient(process.env.DATABASE_URL!);
    await mongoClient.connect();
    const db = mongoClient.db("RescoAI");
    const accountsCollection = db.collection("account");

    const oauthAccount = await accountsCollection.findOne({
      userId: userId,
      providerId: { $in: ["google", "github", "facebook"] },
    });

    await mongoClient.close();
    return !!oauthAccount;
  } catch (error) {
    console.error("Error checking OAuth account:", error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get current session
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as any;
    const userId = user.id;
    console.log(`🔧 Fixing login type for user: ${userId}`);

    // Check if user has OAuth accounts
    const hasOAuthAccount = await checkUserHasOAuthAccount(userId);

    // Determine correct login type
    const correctLoginType: "Direct" | "SSO" = hasOAuthAccount
      ? "SSO"
      : "Direct";

    console.log(
      `🔍 User ${userId} should have login type: ${correctLoginType}`
    );

    // Update the user's login type
    await UserService.getOrCreateExtendedUser(
      userId,
      user.email,
      correctLoginType
    );

    return NextResponse.json({
      success: true,
      message: `Login type updated to ${correctLoginType}`,
      loginType: correctLoginType,
      hasOAuthAccount,
    });
  } catch (error) {
    console.error("Error fixing login type:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
