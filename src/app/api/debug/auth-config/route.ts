import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const googleConfig = {
      hasClientId: !!process.env.GOOGLE_CLIENT_ID,
      hasClientSecret: !!process.env.GOOGLE_CLIENT_SECRET,
      clientIdLength: process.env.GOOGLE_CLIENT_ID?.length || 0,
      clientSecretLength: process.env.GOOGLE_CLIENT_SECRET?.length || 0,
      enabled: !!(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ),
    };

    return NextResponse.json({
      success: true,
      googleOAuth: googleConfig,
      baseURL: process.env.NEXTAUTH_URL,
      environment: process.env.NODE_ENV,
    });
  } catch (error) {
    console.error("Error checking auth config:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
