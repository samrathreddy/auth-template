import connectDB from "./mongodb";
import { ExtendedUser, IExtendedUser } from "./models/user";

export class UserService {
  static async getOrCreateExtendedUser(
    userId: string,
    email?: string,
    loginType?: "Direct" | "SSO"
  ): Promise<IExtendedUser> {
    await connectDB();

    console.log(
      `🔍 Getting/creating extended user for ID: ${userId}, Email: ${email}, LoginType: ${loginType}`
    );

    // Find or create extended user data
    let extendedUser = await ExtendedUser.findOne({ id: userId });

    if (!extendedUser) {
      console.log(`📝 Creating new extended user for ${userId}`);
      extendedUser = new ExtendedUser({
        id: userId,
        email: email || `user-${userId}@unknown.com`, // Fallback email
        plan: "trial",
        welcomeCardShown: false,
        loginType: loginType || "Direct", // Use provided login type or default to Direct
        isTCAccepted: false,
        isDeleted: false,
        monthlyUsage: {
          uploads: 0,
          aiEdits: 0,
          resetDate: new Date(),
        },
      });
      await extendedUser.save();
      console.log(
        `✅ Created extended user with email: ${extendedUser.email}, loginType: ${extendedUser.loginType}`
      );
    } else {
      let needsUpdate = false;

      // Update email if provided and different
      if (email && extendedUser.email !== email) {
        console.log(`📧 Updating email from ${extendedUser.email} to ${email}`);
        extendedUser.email = email;
        needsUpdate = true;
      }

      // Update login type if provided and different
      if (loginType && extendedUser.loginType !== loginType) {
        console.log(
          `🔄 Updating login type from ${extendedUser.loginType} to ${loginType}`
        );
        extendedUser.loginType = loginType;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await extendedUser.save();
        console.log(
          `✅ Updated extended user - email: ${extendedUser.email}, loginType: ${extendedUser.loginType}`
        );
      } else {
        console.log(
          `✅ Found existing extended user with email: ${extendedUser.email}, loginType: ${extendedUser.loginType}`
        );
      }
    }

    return extendedUser;
  }

  static async findUserByEmail(email: string): Promise<IExtendedUser | null> {
    await connectDB();
    return ExtendedUser.findOne({ email, isDeleted: false });
  }

  static async updateUserPlan(
    userId: string,
    plan: "trial" | "pro"
  ): Promise<IExtendedUser> {
    await connectDB();

    const extendedUser = await ExtendedUser.findOneAndUpdate(
      { id: userId },
      { plan },
      { new: true, upsert: true }
    );

    if (!extendedUser) {
      throw new Error("Failed to update user plan");
    }

    return extendedUser;
  }

  static async markWelcomeCardShown(userId: string): Promise<void> {
    await connectDB();

    await ExtendedUser.findOneAndUpdate(
      { id: userId },
      { welcomeCardShown: true },
      { upsert: true }
    );
  }

  static async acceptTermsAndConditions(userId: string): Promise<void> {
    await connectDB();

    await ExtendedUser.findOneAndUpdate(
      { id: userId },
      { isTCAccepted: true },
      { upsert: true }
    );
  }

  static async updateLoginType(
    userId: string,
    loginType: "Direct" | "SSO"
  ): Promise<void> {
    await connectDB();

    console.log(`🔄 Updating login type for user ${userId} to ${loginType}`);

    // First try to find the user
    const existingUser = await ExtendedUser.findOne({ id: userId });

    if (!existingUser) {
      console.error(`❌ User ${userId} not found for login type update`);
      return;
    }

    // Update the login type
    existingUser.loginType = loginType;
    await existingUser.save();

    console.log(
      `✅ Successfully updated login type to ${loginType} for user ${userId}`
    );

    // Verify the update
    const verifyUser = await ExtendedUser.findOne({ id: userId });
    console.log(
      `🔍 Verification - User ${userId} login type is now: ${verifyUser?.loginType}`
    );
  }

  static async incrementUsage(
    userId: string,
    type: "uploads" | "aiEdits"
  ): Promise<IExtendedUser> {
    await connectDB();

    const extendedUser = await this.getOrCreateExtendedUser(userId);

    // Check if we need to reset monthly usage
    const now = new Date();
    const resetDate = new Date(extendedUser.monthlyUsage.resetDate);
    const daysSinceReset = Math.floor(
      (now.getTime() - resetDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceReset >= 30) {
      // Reset monthly usage
      extendedUser.monthlyUsage = {
        uploads: 0,
        aiEdits: 0,
        resetDate: now,
      };
    }

    // Increment usage
    extendedUser.monthlyUsage[type] += 1;
    await extendedUser.save();

    return extendedUser;
  }

  static async checkUsageLimits(userId: string): Promise<{
    uploads: { current: number; limit: number; canUse: boolean };
    aiEdits: { current: number; limit: number; canUse: boolean };
  }> {
    await connectDB();

    const extendedUser = await this.getOrCreateExtendedUser(userId);

    const limits = {
      trial: { uploads: 3, aiEdits: 10 },
      pro: { uploads: -1, aiEdits: -1 }, // -1 means unlimited
    };

    const userLimits = limits[extendedUser.plan];

    return {
      uploads: {
        current: extendedUser.monthlyUsage.uploads,
        limit: userLimits.uploads,
        canUse:
          userLimits.uploads === -1 ||
          extendedUser.monthlyUsage.uploads < userLimits.uploads,
      },
      aiEdits: {
        current: extendedUser.monthlyUsage.aiEdits,
        limit: userLimits.aiEdits,
        canUse:
          userLimits.aiEdits === -1 ||
          extendedUser.monthlyUsage.aiEdits < userLimits.aiEdits,
      },
    };
  }

  static async getFullUserData(userId: string): Promise<{
    extendedUser: IExtendedUser;
    usageLimits: any;
  }> {
    await connectDB();

    // Get extended user data
    const extendedUser = await this.getOrCreateExtendedUser(userId);

    // Get usage limits
    const usageLimits = await this.checkUsageLimits(userId);

    return {
      extendedUser,
      usageLimits,
    };
  }

  static async softDeleteUser(userId: string): Promise<void> {
    await connectDB();

    await ExtendedUser.findOneAndUpdate(
      { id: userId },
      { isDeleted: true },
      { upsert: true }
    );
  }
}

// Helper function to merge BetterAuth user with extended data
export function mergeUserData(
  betterAuthUser: any,
  extendedUser: IExtendedUser
) {
  return {
    ...betterAuthUser,
    plan: extendedUser.plan,
    welcomeCardShown: extendedUser.welcomeCardShown,
    monthlyUsage: extendedUser.monthlyUsage,
    loginType: extendedUser.loginType,
    isTCAccepted: extendedUser.isTCAccepted,
    isDeleted: extendedUser.isDeleted,
    subscription: extendedUser.subscription,
  };
}
