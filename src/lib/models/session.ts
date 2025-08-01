import mongoose, { Schema, Document } from "mongoose";

// Enhanced session interface for tracking
export interface IUserSession extends Document {
  sessionId: string;
  userId: string;
  deviceInfo: {
    userAgent: string;
    browser: string;
    os: string;
    device: string;
  };
  ipAddress: string;
  location?: {
    country?: string;
    city?: string;
    region?: string;
  };
  loginTimestamp: Date;
  lastActivity: Date;
  isCurrentSession: boolean;
  loginType: "Direct" | "SSO";
  provider?: string; // google, etc.
  isSuspicious: boolean;
  suspiciousReasons: string[];
  isActive: boolean;
}

const UserSessionSchema = new Schema<IUserSession>(
  {
    sessionId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    deviceInfo: {
      userAgent: { type: String, required: true },
      browser: { type: String, required: true },
      os: { type: String, required: true },
      device: { type: String, required: true },
    },
    ipAddress: { type: String, required: true },
    location: {
      country: String,
      city: String,
      region: String,
    },
    loginTimestamp: { type: Date, default: Date.now },
    lastActivity: { type: Date, default: Date.now },
    isCurrentSession: { type: Boolean, default: false },
    loginType: { type: String, enum: ["Direct", "SSO"], required: true },
    provider: { type: String }, // for SSO logins
    isSuspicious: { type: Boolean, default: false },
    suspiciousReasons: [{ type: String }],
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

// Create indexes
UserSessionSchema.index({ userId: 1, isActive: 1 });
UserSessionSchema.index({ sessionId: 1 });

// Auto-expire inactive sessions after 30 days (this also creates the lastActivity index)
UserSessionSchema.index(
  { lastActivity: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 }
);

export const UserSession =
  mongoose.models.UserSession ||
  mongoose.model<IUserSession>("UserSession", UserSessionSchema);
