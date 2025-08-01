import { NextRequest, NextResponse } from "next/server";
import { SessionManager } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    console.log("🧹 Starting session cleanup...");

    // Clean up expired sessions (older than 30 days) - completely remove them
    const deletedCount = await SessionManager.cleanupExpiredSessions();

    // Mark inactive sessions (older than 7 days) as inactive
    const inactiveCount = await SessionManager.cleanupInactiveSessions();

    console.log(
      `✅ Deleted ${deletedCount} expired sessions, marked ${inactiveCount} as inactive`
    );

    return NextResponse.json({
      success: true,
      message: `Cleaned up ${deletedCount} expired sessions and marked ${inactiveCount} as inactive`,
      deletedCount,
      inactiveCount,
    });
  } catch (error) {
    console.error("Error during session cleanup:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Allow GET for health checks
export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Session cleanup endpoint is available",
  });
}
