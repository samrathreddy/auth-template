import { NextRequest, NextResponse } from "next/server";
import { ExtendedUser } from "@/lib/models/user";
import connectDB from "@/lib/mongodb";

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Get all extended users for debugging
    const users = await ExtendedUser.find({}).sort({ createdAt: -1 }).limit(10);

    return NextResponse.json({
      success: true,
      count: users.length,
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        loginType: user.loginType,
        plan: user.plan,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Error fetching debug users:", error);
    return NextResponse.json(
      { error: "Internal server error", details: (error as Error).message },
      { status: 500 }
    );
  }
}
