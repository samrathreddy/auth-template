import mongoose, { Schema, Document } from "mongoose";

// User session interface
export interface IUserSession {
  sessionId: string;
  deviceInfo?: string;
  ipAddress?: string;
  loginTimestamp: Date;
  lastActivity: Date;
  isCurrentSession: boolean;
}

// Extended user interface with additional fields
export interface IExtendedUser extends Document {
  // BetterAuth fields (these will be managed by BetterAuth)
  id: string;
  email: string; // Store email for lookup purposes
  emailVerified?: boolean;
  name?: string;
  image?: string;

  // Our additional fields
  plan: "trial" | "pro";
  welcomeCardShown: boolean;
  monthlyUsage: {
    uploads: number;
    aiEdits: number;
    resetDate: Date;
  };
  loginType: "Direct" | "SSO";
  isTCAccepted: boolean;
  isDeleted: boolean;

  // Session management fields
  activeSessions: IUserSession[];

  // Subscription fields
  subscription?: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    status?: string;
    currentPeriodEnd?: Date;
  };

  // Methods
  resetMonthlyUsage(): Promise<IExtendedUser>;
  incrementUsage(type: "uploads" | "aiEdits"): Promise<IExtendedUser>;
  addSession(
    sessionData: Omit<IUserSession, "loginTimestamp" | "lastActivity">
  ): Promise<IExtendedUser>;
  removeSession(sessionId: string): Promise<IExtendedUser>;
  updateSessionActivity(sessionId: string): Promise<IExtendedUser>;
  terminateAllSessions(): Promise<IExtendedUser>;
  checkUsageLimits(): { uploads: boolean; aiEdits: boolean };
  shouldResetUsage(): boolean;
}

const ExtendedUserSchema = new Schema<IExtendedUser>(
  {
    // BetterAuth will handle the core user fields, we just store additional ones
    id: { type: String, required: true, unique: true },
    email: { type: String, required: true, index: true }, // Add email for lookup
    plan: { type: String, enum: ["trial", "pro"], default: "trial" },
    welcomeCardShown: { type: Boolean, default: false },
    monthlyUsage: {
      uploads: { type: Number, default: 0 },
      aiEdits: { type: Number, default: 0 },
      resetDate: { type: Date, default: () => new Date() },
    },
    loginType: { type: String, enum: ["Direct", "SSO"], default: "Direct" },
    isTCAccepted: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },

    // Session management fields
    activeSessions: [
      {
        sessionId: { type: String, required: true },
        deviceInfo: String,
        ipAddress: String,
        loginTimestamp: { type: Date, default: Date.now },
        lastActivity: { type: Date, default: Date.now },
        isCurrentSession: { type: Boolean, default: false },
      },
    ],

    subscription: {
      stripeCustomerId: String,
      stripeSubscriptionId: String,
      status: String,
      currentPeriodEnd: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes are already created via field definitions with index: true
// No need to create duplicate indexes here

// Method to reset monthly usage
ExtendedUserSchema.methods.resetMonthlyUsage = function () {
  this.monthlyUsage = {
    uploads: 0,
    aiEdits: 0,
    resetDate: new Date(),
  };
  return this.save();
};

// Method to increment usage
ExtendedUserSchema.methods.incrementUsage = function (
  type: "uploads" | "aiEdits"
) {
  this.monthlyUsage[type] += 1;
  return this.save();
};

// Method to check if usage should be reset (monthly)
ExtendedUserSchema.methods.shouldResetUsage = function () {
  const now = new Date();
  const resetDate = new Date(this.monthlyUsage.resetDate);

  // Check if a month has passed since last reset
  const monthsDiff =
    (now.getFullYear() - resetDate.getFullYear()) * 12 +
    (now.getMonth() - resetDate.getMonth());

  return monthsDiff >= 1;
};

// Method to check usage limits
ExtendedUserSchema.methods.checkUsageLimits = function () {
  if (this.plan === "pro") {
    return { uploads: true, aiEdits: true }; // Pro users have unlimited access
  }

  // Trial users have limits: 3 uploads, 10 AI edits per month
  return {
    uploads: this.monthlyUsage.uploads < 3,
    aiEdits: this.monthlyUsage.aiEdits < 10,
  };
};

// Method to add a new session
ExtendedUserSchema.methods.addSession = function (
  sessionData: Omit<IUserSession, "loginTimestamp" | "lastActivity">
) {
  // Mark all existing sessions as not current
  this.activeSessions.forEach((session: IUserSession) => {
    session.isCurrentSession = false;
  });

  // Add new session
  this.activeSessions.push({
    ...sessionData,
    loginTimestamp: new Date(),
    lastActivity: new Date(),
  });

  return this.save();
};

// Method to remove a session
ExtendedUserSchema.methods.removeSession = function (sessionId: string) {
  this.activeSessions = this.activeSessions.filter(
    (session: IUserSession) => session.sessionId !== sessionId
  );
  return this.save();
};

// Method to update session activity
ExtendedUserSchema.methods.updateSessionActivity = function (
  sessionId: string
) {
  const session = this.activeSessions.find(
    (s: IUserSession) => s.sessionId === sessionId
  );

  if (session) {
    session.lastActivity = new Date();
    return this.save();
  }

  return Promise.resolve(this);
};

// Method to terminate all sessions
ExtendedUserSchema.methods.terminateAllSessions = function () {
  this.activeSessions = [];
  return this.save();
};

// Static method to find or create extended user data
ExtendedUserSchema.statics.findOrCreateExtended = async function (
  userId: string,
  userData: any
) {
  let extendedUser = await this.findOne({ id: userId });

  if (!extendedUser) {
    extendedUser = new this({
      id: userId,
      email: userData.email || "",
      plan: "trial",
      welcomeCardShown: false,
      loginType: userData.provider ? "SSO" : "Direct",
      isTCAccepted: false,
      isDeleted: false,
      activeSessions: [],
    });
    await extendedUser.save();
  }

  return extendedUser;
};

// Static method to auto-reset usage if needed
ExtendedUserSchema.statics.autoResetUsageIfNeeded = async function (
  userId: string
) {
  const user = await this.findOne({ id: userId });

  if (user && user.shouldResetUsage()) {
    await user.resetMonthlyUsage();
    return user;
  }

  return user;
};

export const ExtendedUser =
  mongoose.models.ExtendedUser ||
  mongoose.model<IExtendedUser>("ExtendedUser", ExtendedUserSchema);
