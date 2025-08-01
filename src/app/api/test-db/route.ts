import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { UserSession } from "@/lib/models/session";

export async function GET(request: NextRequest) {
  try {
    console.log("Testing database connection...");

    // Test MongoDB connection
    await connectDB();
    console.log("✅ MongoDB connected successfully");

    // Test UserSession model
    const sessionCount = await UserSession.countDocuments();
    console.log(
      "✅ UserSession model working, found",
      sessionCount,
      "sessions"
    );

    return NextResponse.json({
      success: true,
      message: "Database connection successful",
      sessionCount,
      databaseName: process.env.MONGODB_URI?.split("/").pop()?.split("?")[0],
    });
  } catch (error) {
    console.error("❌ Database test failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Database connection failed",
        details: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
