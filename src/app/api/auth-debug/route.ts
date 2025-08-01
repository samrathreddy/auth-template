import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    return NextResponse.json({
      success: true,
      hasSession: !!session,
      sessionId: session ? (session.session as any)?.id : null,
      userId: session ? (session.user as any)?.id : null,
      userEmail: session ? (session.user as any)?.email : null,
    });
  } catch (error) {
    console.error("Error checking auth session:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to check session",
        details: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
