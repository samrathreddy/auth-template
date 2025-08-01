import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { SessionInvalidationManager } from "./session-invalidation";
import { SessionManager } from "./session";

export async function validateSessionMiddleware(
  request: NextRequest,
  response: NextResponse
): Promise<NextResponse> {
  try {
    // Skip validation for auth endpoints and static files
    const url = new URL(request.url);
    if (
      url.pathname.startsWith("/api/auth/") ||
      url.pathname.startsWith("/_next/") ||
      url.pathname.startsWith("/favicon") ||
      url.pathname.includes(".")
    ) {
      return response;
    }

    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return response; // No session to validate
    }

    const sessionData = session.session as any;
    const userData = session.user as any;
    const userId = userData.id;
    const sessionId = sessionData.id;

    // Get session creation time from our tracking system
    const trackedSession = await SessionManager.getSessionById(sessionId);

    if (!trackedSession) {
      console.log(`⚠️ Session ${sessionId} not found in tracking system`);
      return response;
    }

    // Check if this session should be invalidated
    const shouldInvalidate =
      await SessionInvalidationManager.shouldInvalidateSession(
        userId,
        trackedSession.loginTimestamp
      );

    if (shouldInvalidate) {
      console.log(`🚫 Invalidating session ${sessionId} for user ${userId}`);

      // Mark session as inactive in our tracking
      await SessionManager.terminateSession(sessionId, userId);

      // Create a response that clears the auth cookies
      const newResponse = NextResponse.redirect(
        new URL("/sign-in", request.url)
      );

      // Clear BetterAuth cookies
      newResponse.cookies.delete("better-auth.session_token");
      newResponse.cookies.delete("better-auth.csrf_token");

      return newResponse;
    }

    return response;
  } catch (error) {
    console.error("❌ Session validation middleware error:", error);
    return response; // Don't break the request flow
  }
}
