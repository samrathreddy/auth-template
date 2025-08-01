import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { SessionManager } from "./session";

export async function authMiddleware(request: NextRequest) {
  try {
    // Get session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (session) {
      // Update session activity in our tracking system
      await SessionManager.updateSessionActivity((session.session as any).id);

      // Add user info to request headers for API routes
      const response = NextResponse.next();
      response.headers.set("x-user-id", (session.user as any).id);
      response.headers.set("x-session-id", (session.session as any).id);

      return response;
    }

    return NextResponse.next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return NextResponse.next();
  }
}

// Helper function to create session tracking on login
export async function createSessionTracking(
  sessionId: string,
  userId: string,
  request: Request,
  loginType: "Direct" | "SSO",
  provider?: string
) {
  try {
    await SessionManager.createSession(
      sessionId,
      userId,
      request,
      loginType,
      provider
    );
  } catch (error) {
    console.error("Failed to create session tracking:", error);
    // Don't fail the login process if session tracking fails
  }
}
