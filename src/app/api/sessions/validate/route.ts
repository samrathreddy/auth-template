import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SessionInvalidationManager } from "@/lib/session-invalidation";
import { SessionManager } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ valid: false, reason: "No session found" });
    }

    const sessionData = session.session as any;
    const userData = session.user as any;
    const userId = userData.id;
    const sessionId = sessionData.id;

    // Get session creation time from our tracking system
    const trackedSession = await SessionManager.getSessionById(sessionId);

    if (!trackedSession) {
      console.log(`⚠️ Session ${sessionId} not found in tracking system`);
      return NextResponse.json({ valid: false, reason: "Session not tracked" });
    }

    // Check if this session should be invalidated
    const shouldInvalidate =
      await SessionInvalidationManager.shouldInvalidateSession(
        userId,
        trackedSession.loginTimestamp
      );

    if (shouldInvalidate) {
      console.log(`🚫 Session ${sessionId} should be invalidated`);

      // Mark session as inactive in our tracking
      await SessionManager.terminateSession(sessionId, userId);

      return NextResponse.json({
        valid: false,
        reason: "Session invalidated by admin action",
      });
    }

    // Update last activity
    await SessionManager.updateSessionActivity(sessionId);

    return NextResponse.json({ valid: true });
  } catch (error) {
    console.error("Error validating session:", error);
    return NextResponse.json(
      { valid: false, reason: "Internal server error" },
      { status: 500 }
    );
  }
}
