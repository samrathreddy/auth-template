import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SessionManager, formatSessionForDisplay } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    console.log("Fetching sessions for user:", userId);

    // Get all active sessions for the user
    const userSessions = await SessionManager.getUserSessions(userId);
    console.log("Found sessions:", userSessions.length);

    // Format sessions for display
    const formattedSessions = userSessions.map(formatSessionForDisplay);

    return NextResponse.json({
      success: true,
      sessions: formattedSessions,
    });
  } catch (error) {
    console.error("Error fetching user sessions:", error);

    // Provide more specific error information
    if (error instanceof Error) {
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          process.env.NODE_ENV === "development"
            ? (error as Error).message
            : undefined,
      },
      { status: 500 }
    );
  }
}
