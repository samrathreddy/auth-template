import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SessionManager } from "@/lib/session";
import { SessionInvalidationManager } from "@/lib/session-invalidation";

export async function POST(request: NextRequest) {
  try {
    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { keepCurrentSession = false } = await request.json();
    const userId = (session.user as any).id;
    const currentSessionId = (session.session as any).id;

    console.log(
      `🔒 Revoking all sessions for user ${userId}, keepCurrent: ${keepCurrentSession}`
    );

    // Set session invalidation timestamp - this will invalidate all existing sessions
    const invalidationTime =
      await SessionInvalidationManager.invalidateAllUserSessions(userId);

    // Terminate sessions in our tracking system
    const terminatedCount = await SessionManager.terminateAllSessions(
      userId,
      keepCurrentSession ? currentSessionId : undefined
    );

    console.log(
      `✅ Set invalidation timestamp and terminated ${terminatedCount} sessions in tracking system`
    );

    // If not keeping current session, also sign out the current user from BetterAuth
    if (!keepCurrentSession) {
      try {
        await auth.api.signOut({
          headers: request.headers,
        });
        console.log("✅ Current session signed out from BetterAuth");
      } catch (signOutError) {
        console.error("❌ Failed to sign out current session:", signOutError);
      }
    }

    return NextResponse.json({
      success: true,
      message: `${terminatedCount} session(s) revoked successfully`,
      terminatedCount,
      keepCurrentSession,
    });
  } catch (error) {
    console.error("Error revoking all sessions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
