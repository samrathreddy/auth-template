import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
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

    const { sessionId } = await request.json();

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    const userId = (session.user as any).id;
    const currentSessionId = (session.session as any).id;

    console.log(`🔒 Revoking session ${sessionId} for user ${userId}`);

    // Don't allow revoking the current session through this endpoint
    if (sessionId === currentSessionId) {
      return NextResponse.json(
        { error: "Cannot revoke current session. Use sign out instead." },
        { status: 400 }
      );
    }

    // Terminate the session in our tracking system
    const terminated = await SessionManager.terminateSession(sessionId, userId);

    if (!terminated) {
      return NextResponse.json(
        { error: "Session not found or already terminated" },
        { status: 404 }
      );
    }

    console.log(`✅ Session ${sessionId} terminated successfully`);

    return NextResponse.json({
      success: true,
      message: "Session revoked successfully",
    });
  } catch (error) {
    console.error("Error revoking session:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
