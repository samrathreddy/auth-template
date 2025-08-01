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
    const { loginType } = await request.json();

    console.log(`🔧 Fixing user ${userData.id} with email ${userData.email}`);

    // Create/update extended user with correct data
    await UserService.getOrCreateExtendedUser(userData.id, userData.email);

    if (loginType) {
      await UserService.updateLoginType(userData.id, loginType);
    }

    // Get the updated user to verify
    const updatedUser = await UserService.findUserByEmail(userData.email);

    return NextResponse.json({
      success: true,
      message: "User fixed successfully",
      user: {
        id: updatedUser?.id,
        email: updatedUser?.email,
        loginType: updatedUser?.loginType,
      },
    });
  } catch (error) {
    console.error("Error fixing user:", error);
    return NextResponse.json(
      { error: "Internal server error", details: (error as Error).message },
      { status: 500 }
    );
  }
}
