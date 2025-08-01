import connectDB from "./mongodb";
import { UserSession, IUserSession } from "./models/session";
import {
  parseUserAgent,
  getClientIP,
  getLocationFromIP,
  DeviceInfo,
} from "./utils/device-detection";
import {
  analyzeSuspiciousActivity,
  generateSecurityAlert,
} from "./utils/security-analysis";

export class SessionManager {
  static async createSession(
    sessionId: string,
    userId: string,
    request: Request,
    loginType: "Direct" | "SSO",
    provider?: string
  ): Promise<IUserSession> {
    await connectDB();

    const userAgent = request.headers.get("user-agent") || "";
    const ipAddress = getClientIP(request);
    const deviceInfo = parseUserAgent(userAgent);
    const location = await getLocationFromIP(ipAddress);

    // Get existing sessions for security analysis
    const existingSessions = await UserSession.find({
      userId,
      isActive: true,
    }).sort({ lastActivity: -1 });

    // Mark all other sessions as not current
    await UserSession.updateMany(
      { userId, isActive: true },
      { isCurrentSession: false }
    );

    // Create new session data
    const sessionData: Partial<IUserSession> = {
      sessionId,
      userId,
      deviceInfo,
      ipAddress,
      location: location || undefined,
      loginType,
      provider,
      isCurrentSession: true,
      isActive: true,
    };

    // Analyze for suspicious activity
    const securityAnalysis = analyzeSuspiciousActivity(
      sessionData,
      existingSessions
    );

    // Create the session
    const session = new UserSession({
      ...sessionData,
      isSuspicious: securityAnalysis.isSuspicious,
      suspiciousReasons: securityAnalysis.reasons,
    });

    await session.save();

    // Log security alert if suspicious
    if (securityAnalysis.isSuspicious) {
      const alert = generateSecurityAlert(
        userId,
        securityAnalysis,
        sessionData
      );
      console.warn(`[SECURITY] ${alert}`);

      // In production, you might want to send email notifications here
      // await sendSecurityAlert(userId, alert);
    }

    return session;
  }

  static async updateSessionActivity(sessionId: string): Promise<void> {
    await connectDB();

    await UserSession.findOneAndUpdate(
      { sessionId, isActive: true },
      {
        lastActivity: new Date(),
        isCurrentSession: true,
      }
    );
  }

  static async getUserSessions(userId: string): Promise<IUserSession[]> {
    try {
      await connectDB();
      console.log("Database connected, querying sessions for user:", userId);

      const sessions = await UserSession.find({
        userId,
        isActive: true,
      }).sort({ lastActivity: -1 });

      console.log("Query completed, found sessions:", sessions.length);

      // Clean up any sessions that might be stale
      // This helps ensure the list stays accurate
      const validSessions = [];
      for (const session of sessions) {
        // Check if session is older than 30 days and mark as inactive
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        if (session.lastActivity < thirtyDaysAgo) {
          await UserSession.findByIdAndUpdate(session._id, {
            isActive: false,
            isCurrentSession: false,
          });
          console.log(`Cleaned up expired session: ${session.sessionId}`);
        } else {
          validSessions.push(session);
        }
      }

      return validSessions;
    } catch (error) {
      console.error("Error in getUserSessions:", error);
      throw error;
    }
  }

  static async terminateSession(
    sessionId: string,
    userId: string
  ): Promise<boolean> {
    await connectDB();

    const result = await UserSession.findOneAndUpdate(
      { sessionId, userId, isActive: true },
      {
        isActive: false,
        isCurrentSession: false,
      }
    );

    return !!result;
  }

  static async terminateAllSessions(
    userId: string,
    exceptSessionId?: string
  ): Promise<number> {
    await connectDB();

    const filter: any = { userId, isActive: true };
    if (exceptSessionId) {
      filter.sessionId = { $ne: exceptSessionId };
    }

    const result = await UserSession.updateMany(filter, {
      isActive: false,
      isCurrentSession: false,
    });

    return result.modifiedCount;
  }

  static async cleanupExpiredSessions(): Promise<number> {
    await connectDB();

    // Remove sessions inactive for more than 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const result = await UserSession.deleteMany({
      lastActivity: { $lt: thirtyDaysAgo },
    });

    return result.deletedCount;
  }

  static async cleanupInactiveSessions(): Promise<number> {
    await connectDB();

    // Mark sessions as inactive if they haven't been active for more than 7 days
    // This helps keep the session list clean
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const result = await UserSession.updateMany(
      {
        lastActivity: { $lt: sevenDaysAgo },
        isActive: true,
      },
      {
        isActive: false,
        isCurrentSession: false,
      }
    );

    return result.modifiedCount;
  }

  static async getSessionById(sessionId: string): Promise<IUserSession | null> {
    await connectDB();

    return UserSession.findOne({
      sessionId,
      isActive: true,
    });
  }

  static async isSessionValid(
    sessionId: string,
    userId: string
  ): Promise<boolean> {
    await connectDB();

    const session = await UserSession.findOne({
      sessionId,
      userId,
      isActive: true,
    });

    if (!session) return false;

    // Update last activity
    await this.updateSessionActivity(sessionId);

    return true;
  }

  static async syncSessionWithBetterAuth(sessionId: string): Promise<void> {
    await connectDB();

    // Mark session as inactive in our tracking system
    // This is called when we know BetterAuth has invalidated a session
    await UserSession.findOneAndUpdate(
      { sessionId, isActive: true },
      {
        isActive: false,
        isCurrentSession: false,
      }
    );
  }
}

// Utility function to format session for display
export function formatSessionForDisplay(session: IUserSession) {
  return {
    id: session.sessionId,
    deviceInfo: `${session.deviceInfo.browser} on ${session.deviceInfo.os}`,
    deviceType: session.deviceInfo.device,
    ipAddress: session.ipAddress,
    location: session.location
      ? `${session.location.city}, ${session.location.country}`
      : "Unknown location",
    loginTimestamp: session.loginTimestamp,
    lastActivity: session.lastActivity,
    isCurrentSession: session.isCurrentSession,
    loginType: session.loginType,
    provider: session.provider,
    isSuspicious: session.isSuspicious,
    suspiciousReasons: session.suspiciousReasons,
  };
}
