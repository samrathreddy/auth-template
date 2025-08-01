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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userData = session.user as any;
    const userId = userData.id;

    // Get all sessions for this user
    const userSessions = await SessionManager.getUserSessions(userId);

    // Get invalidation timestamp
    const invalidationTime =
      await SessionInvalidationManager.getInvalidationTimestamp(userId);

    // Check which sessions should be invalidated
    const sessionValidation = await Promise.all(
      userSessions.map(async (session) => {
        const shouldInvalidate =
          await SessionInvalidationManager.shouldInvalidateSession(
            userId,
            session.loginTimestamp
          );

        return {
          sessionId: session.sessionId,
          loginTimestamp: session.loginTimestamp,
          shouldInvalidate,
          isActive: session.isActive,
        };
      })
    );

    return NextResponse.json({
      success: true,
      userId,
      invalidationTime,
      sessions: sessionValidation,
      totalSessions: userSessions.length,
    });
  } catch (error) {
    console.error("Error testing session invalidation:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Allow GET for easy testing
export async function GET(request: NextRequest) {
  return POST(request);
}
