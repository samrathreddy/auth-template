import connectDB from "./mongodb";
import {
  UserSessionInvalidation,
  IUserSessionInvalidation,
} from "./models/user-session-invalidation";

export class SessionInvalidationManager {
  /**
   * Invalidate all sessions for a user created before the current timestamp
   */
  static async invalidateAllUserSessions(userId: string): Promise<Date> {
    await connectDB();

    const invalidationTime = new Date();

    await UserSessionInvalidation.findOneAndUpdate(
      { userId },
      {
        userId,
        invalidateAllBefore: invalidationTime,
      },
      {
        upsert: true,
        new: true,
      }
    );

    console.log(
      `🔒 Set session invalidation for user ${userId} at ${invalidationTime}`
    );
    return invalidationTime;
  }

  /**
   * Check if a session should be invalidated based on its creation time
   */
  static async shouldInvalidateSession(
    userId: string,
    sessionCreatedAt: Date
  ): Promise<boolean> {
    await connectDB();

    const invalidation = await UserSessionInvalidation.findOne({ userId });

    if (!invalidation) {
      return false; // No invalidation set for this user
    }

    // If session was created before the invalidation timestamp, it should be invalidated
    const shouldInvalidate =
      sessionCreatedAt < invalidation.invalidateAllBefore;

    if (shouldInvalidate) {
      console.log(
        `🚫 Session should be invalidated - created at ${sessionCreatedAt}, invalidate before ${invalidation.invalidateAllBefore}`
      );
    }

    return shouldInvalidate;
  }

  /**
   * Get the invalidation timestamp for a user
   */
  static async getInvalidationTimestamp(userId: string): Promise<Date | null> {
    await connectDB();

    const invalidation = await UserSessionInvalidation.findOne({ userId });
    return invalidation?.invalidateAllBefore || null;
  }

  /**
   * Clear invalidation for a user (useful for testing or cleanup)
   */
  static async clearInvalidation(userId: string): Promise<void> {
    await connectDB();

    await UserSessionInvalidation.deleteOne({ userId });
    console.log(`🧹 Cleared session invalidation for user ${userId}`);
  }
}
