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

    const userId = (session.user as any).id;
    const currentSessionId = (session.session as any).id;

    console.log(
      `🔒 Terminating current session ${currentSessionId} for user ${userId}`
    );

    // Terminate the current session in our tracking system
    const terminated = await SessionManager.terminateSession(
      currentSessionId,
      userId
    );

    if (!terminated) {
      console.warn(`Session ${currentSessionId} not found in tracking system`);
    }

    return NextResponse.json({
      success: true,
      message: "Session terminated successfully",
    });
  } catch (error) {
    console.error("Error terminating session:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
