import { auth, initializeAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { createSessionMiddleware } from "@/lib/auth-session-middleware";
import { NextRequest } from "next/server";

// Initialize database connection before handling auth requests
const handler = async (request: Request) => {
  try {
    // Log the auth request for debugging
    const url = new URL(request.url);
    console.log(`🔐 BetterAuth ${request.method} ${url.pathname}`);

    await initializeAuth();
    const authHandlers = toNextJsHandler(auth);

    let response;
    // Determine the method and call appropriate handler
    if (request.method === "GET") {
      response = await authHandlers.GET(request);
    } else if (request.method === "POST") {
      response = await authHandlers.POST(request);
    } else {
      return new Response("Method Not Allowed", { status: 405 });
    }

    // Apply session middleware after auth processing
    try {
      await createSessionMiddleware(request as NextRequest, response as any);
    } catch (middlewareError) {
      console.error("Session middleware error:", middlewareError);
      // Don't fail the auth response if middleware fails
    }

    return response;
  } catch (error) {
    console.error("Auth handler error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
};

export { handler as GET, handler as POST };
