import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { UserService } from "@/lib/user-service";

export async function POST(request: NextRequest) {
  try {
    // Get current session
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as any;
    const userId = user.id;

    console.log(`✅ Marking welcome card as shown for user: ${userId}`);

    // Mark welcome card as shown
    await UserService.markWelcomeCardShown(userId);

    return NextResponse.json({
      success: true,
      message: "Welcome card marked as shown",
    });
  } catch (error) {
    console.error("Error marking welcome card as shown:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
