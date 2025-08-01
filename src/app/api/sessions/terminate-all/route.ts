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

    const { keepCurrentSession = true } = await request.json();

    // Terminate all sessions, optionally keeping the current one
    const terminatedCount = await SessionManager.terminateAllSessions(
      (session.user as any).id,
      keepCurrentSession ? (session.session as any).id : undefined
    );

    // If not keeping current session, also invalidate the BetterAuth session
    if (!keepCurrentSession) {
      await auth.api.signOut({
        headers: request.headers,
      });
    }

    return NextResponse.json({
      success: true,
      message: `${terminatedCount} session(s) terminated successfully`,
      terminatedCount,
    });
  } catch (error) {
    console.error("Error terminating all sessions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
