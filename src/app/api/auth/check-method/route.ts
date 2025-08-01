import { NextRequest, NextResponse } from "next/server";
import { UserService } from "@/lib/user-service";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    console.log(`🔍 Checking auth method for email: ${email}`);

    // Check if user exists with this email
    const existingUser = await UserService.findUserByEmail(email);

    if (!existingUser) {
      console.log(`📧 No existing user found for ${email}`);
      return NextResponse.json({
        success: true,
        email,
        hasAccount: false,
        preferredMethod: null,
        provider: null,
        suggestion: null,
      });
    }

    console.log(
      `👤 Found existing user with login type: ${existingUser.loginType}`
    );

    // User exists, determine their preferred method and create suggestion
    let suggestion = null;

    if (existingUser.loginType === "SSO") {
      suggestion = {
        type: "sso",
        message:
          "You previously signed up with Google. Continue with Google for faster access.",
        action: "Continue with Google",
        provider: "google",
      };
    } else if (existingUser.loginType === "Direct") {
      suggestion = {
        type: "direct",
        message:
          "You have an account with this email. Sign in with your password.",
        action: "Sign in with password",
        provider: null,
      };
    }

    return NextResponse.json({
      success: true,
      email,
      hasAccount: true,
      preferredMethod: existingUser.loginType,
      provider: existingUser.loginType === "SSO" ? "google" : null,
      suggestion,
    });
  } catch (error) {
    console.error("Error checking auth method:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
