import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SessionManager } from "@/lib/session";
import { UserService } from "@/lib/user-service";

export async function POST(request: NextRequest) {
  try {
    console.log("🔍 Manual session check triggered");

    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json(
        { error: "No active session found" },
        { status: 401 }
      );
    }

    const sessionData = session.session as any;
    const userData = session.user as any;

    console.log("✅ Found active BetterAuth session:", sessionData?.id);
    console.log("✅ User:", userData?.id, userData?.email);

    // Check if we already have this session tracked
    const existingSession = await SessionManager.getSessionById(sessionData.id);

    if (existingSession) {
      return NextResponse.json({
        success: true,
        message: "Session already tracked",
        sessionId: sessionData.id,
        userId: userData.id,
        existing: true,
      });
    }

    console.log("🆕 Creating new session tracking...");

    // Get login type from request body or default to Direct
    const { loginType = "Direct", provider } = await request
      .json()
      .catch(() => ({}));

    // Create session tracking
    await SessionManager.createSession(
      sessionData.id,
      userData.id,
      request,
      loginType,
      provider
    );

    // Update user login type
    await UserService.updateLoginType(userData.id, loginType);

    console.log("✅ Session tracking created manually");

    return NextResponse.json({
      success: true,
      message: "Session tracking created successfully",
      sessionId: sessionData.id,
      userId: userData.id,
      loginType,
      provider,
      existing: false,
    });
  } catch (error) {
    console.error("❌ Error in manual session creation:", error);
    return NextResponse.json(
      {
        error: "Failed to create session tracking",
        details: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
