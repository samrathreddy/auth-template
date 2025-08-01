import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { UserService } from "@/lib/user-service";

export async function POST(request: NextRequest) {
  try {
    // Get current session from BetterAuth
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userData = session.user as any;

    console.log(`🔧 Force updating user ${userData.id} to SSO`);
    console.log(`📧 User email: ${userData.email}`);

    // Force create/update extended user with SSO login type
    await UserService.getOrCreateExtendedUser(userData.id, userData.email);
    await UserService.updateLoginType(userData.id, "SSO");

    // Verify the update
    const updatedUser = await UserService.findUserByEmail(userData.email);

    return NextResponse.json({
      success: true,
      message: "User forced to SSO successfully",
      user: {
        id: updatedUser?.id,
        email: updatedUser?.email,
        loginType: updatedUser?.loginType,
      },
    });
  } catch (error) {
    console.error("Error forcing SSO:", error);
    return NextResponse.json(
      { error: "Internal server error", details: (error as Error).message },
      { status: 500 }
    );
  }
}
