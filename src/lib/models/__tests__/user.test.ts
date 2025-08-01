import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { ExtendedUser, IExtendedUser, IUserSession } from "../user";

describe("User Model", () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await ExtendedUser.deleteMany({});
  });

  describe("User Creation", () => {
    it("should create a user with default values", async () => {
      const userData = {
        id: "test-user-1",
        email: "test@example.com",
      };

      const user = new ExtendedUser(userData);
      await user.save();

      expect(user.plan).toBe("trial");
      expect(user.welcomeCardShown).toBe(false);
      expect(user.monthlyUsage.uploads).toBe(0);
      expect(user.monthlyUsage.aiEdits).toBe(0);
      expect(user.loginType).toBe("Direct");
      expect(user.isTCAccepted).toBe(false);
      expect(user.isDeleted).toBe(false);
      expect(user.activeSessions).toEqual([]);
    });

    it("should create a user with custom values", async () => {
      const userData = {
        id: "test-user-2",
        email: "test2@example.com",
        plan: "pro" as const,
        welcomeCardShown: true,
        loginType: "SSO" as const,
        isTCAccepted: true,
      };

      const user = new ExtendedUser(userData);
      await user.save();

      expect(user.plan).toBe("pro");
      expect(user.welcomeCardShown).toBe(true);
      expect(user.loginType).toBe("SSO");
      expect(user.isTCAccepted).toBe(true);
    });
  });

  describe("Monthly Usage Management", () => {
    let user: IExtendedUser;

    beforeEach(async () => {
      user = new ExtendedUser({
        id: "test-user-usage",
        email: "usage@example.com",
      });
      await user.save();
    });

    it("should increment upload usage", async () => {
      await user.incrementUsage("uploads");
      expect(user.monthlyUsage.uploads).toBe(1);

      await user.incrementUsage("uploads");
      expect(user.monthlyUsage.uploads).toBe(2);
    });

    it("should increment AI edit usage", async () => {
      await user.incrementUsage("aiEdits");
      expect(user.monthlyUsage.aiEdits).toBe(1);

      await user.incrementUsage("aiEdits");
      expect(user.monthlyUsage.aiEdits).toBe(2);
    });

    it("should reset monthly usage", async () => {
      // Set some usage
      user.monthlyUsage.uploads = 5;
      user.monthlyUsage.aiEdits = 8;
      await user.save();

      // Reset usage
      await user.resetMonthlyUsage();

      expect(user.monthlyUsage.uploads).toBe(0);
      expect(user.monthlyUsage.aiEdits).toBe(0);
      expect(user.monthlyUsage.resetDate).toBeInstanceOf(Date);
    });

    it("should check if usage should be reset (monthly)", () => {
      // Set reset date to 2 months ago
      const twoMonthsAgo = new Date();
      twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
      user.monthlyUsage.resetDate = twoMonthsAgo;

      expect(user.shouldResetUsage()).toBe(true);

      // Set reset date to yesterday
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      user.monthlyUsage.resetDate = yesterday;

      expect(user.shouldResetUsage()).toBe(false);
    });
  });

  describe("Usage Limits", () => {
    it("should return correct limits for trial users", async () => {
      const trialUser = new ExtendedUser({
        id: "trial-user",
        email: "trial@example.com",
        plan: "trial",
      });
      await trialUser.save();

      // Within limits
      let limits = trialUser.checkUsageLimits();
      expect(limits.uploads).toBe(true);
      expect(limits.aiEdits).toBe(true);

      // At upload limit
      trialUser.monthlyUsage.uploads = 3;
      limits = trialUser.checkUsageLimits();
      expect(limits.uploads).toBe(false);
      expect(limits.aiEdits).toBe(true);

      // At AI edit limit
      trialUser.monthlyUsage.uploads = 2;
      trialUser.monthlyUsage.aiEdits = 10;
      limits = trialUser.checkUsageLimits();
      expect(limits.uploads).toBe(true);
      expect(limits.aiEdits).toBe(false);
    });

    it("should return unlimited access for pro users", async () => {
      const proUser = new ExtendedUser({
        id: "pro-user",
        email: "pro@example.com",
        plan: "pro",
      });
      await proUser.save();

      // Even with high usage, pro users should have unlimited access
      proUser.monthlyUsage.uploads = 100;
      proUser.monthlyUsage.aiEdits = 100;

      const limits = proUser.checkUsageLimits();
      expect(limits.uploads).toBe(true);
      expect(limits.aiEdits).toBe(true);
    });
  });

  describe("Session Management", () => {
    let user: IExtendedUser;

    beforeEach(async () => {
      user = new ExtendedUser({
        id: "session-user",
        email: "session@example.com",
      });
      await user.save();
    });

    it("should add a new session", async () => {
      const sessionData: Omit<IUserSession, "loginTimestamp" | "lastActivity"> =
        {
          sessionId: "session-1",
          deviceInfo: "Chrome on Windows",
          ipAddress: "192.168.1.1",
          isCurrentSession: true,
        };

      await user.addSession(sessionData);

      expect(user.activeSessions).toHaveLength(1);
      expect(user.activeSessions[0].sessionId).toBe("session-1");
      expect(user.activeSessions[0].deviceInfo).toBe("Chrome on Windows");
      expect(user.activeSessions[0].ipAddress).toBe("192.168.1.1");
      expect(user.activeSessions[0].isCurrentSession).toBe(true);
      expect(user.activeSessions[0].loginTimestamp).toBeInstanceOf(Date);
      expect(user.activeSessions[0].lastActivity).toBeInstanceOf(Date);
    });

    it("should mark previous sessions as not current when adding new session", async () => {
      // Add first session
      await user.addSession({
        sessionId: "session-1",
        deviceInfo: "Chrome on Windows",
        ipAddress: "192.168.1.1",
        isCurrentSession: true,
      });

      // Add second session
      await user.addSession({
        sessionId: "session-2",
        deviceInfo: "Firefox on Mac",
        ipAddress: "192.168.1.2",
        isCurrentSession: true,
      });

      expect(user.activeSessions).toHaveLength(2);
      expect(user.activeSessions[0].isCurrentSession).toBe(false);
      expect(user.activeSessions[1].isCurrentSession).toBe(true);
    });

    it("should remove a session", async () => {
      // Add two sessions
      await user.addSession({
        sessionId: "session-1",
        deviceInfo: "Chrome on Windows",
        ipAddress: "192.168.1.1",
        isCurrentSession: false,
      });

      await user.addSession({
        sessionId: "session-2",
        deviceInfo: "Firefox on Mac",
        ipAddress: "192.168.1.2",
        isCurrentSession: true,
      });

      expect(user.activeSessions).toHaveLength(2);

      // Remove first session
      await user.removeSession("session-1");

      expect(user.activeSessions).toHaveLength(1);
      expect(user.activeSessions[0].sessionId).toBe("session-2");
    });

    it("should update session activity", async () => {
      await user.addSession({
        sessionId: "session-1",
        deviceInfo: "Chrome on Windows",
        ipAddress: "192.168.1.1",
        isCurrentSession: true,
      });

      const originalActivity = user.activeSessions[0].lastActivity;

      // Wait a bit to ensure different timestamp
      await new Promise((resolve) => setTimeout(resolve, 10));

      await user.updateSessionActivity("session-1");

      expect(user.activeSessions[0].lastActivity.getTime()).toBeGreaterThan(
        originalActivity.getTime()
      );
    });

    it("should not update activity for non-existent session", async () => {
      await user.addSession({
        sessionId: "session-1",
        deviceInfo: "Chrome on Windows",
        ipAddress: "192.168.1.1",
        isCurrentSession: true,
      });

      const originalActivity = user.activeSessions[0].lastActivity;

      await user.updateSessionActivity("non-existent-session");

      expect(user.activeSessions[0].lastActivity).toEqual(originalActivity);
    });

    it("should terminate all sessions", async () => {
      // Add multiple sessions
      await user.addSession({
        sessionId: "session-1",
        deviceInfo: "Chrome on Windows",
        ipAddress: "192.168.1.1",
        isCurrentSession: false,
      });

      await user.addSession({
        sessionId: "session-2",
        deviceInfo: "Firefox on Mac",
        ipAddress: "192.168.1.2",
        isCurrentSession: true,
      });

      expect(user.activeSessions).toHaveLength(2);

      await user.terminateAllSessions();

      expect(user.activeSessions).toHaveLength(0);
    });
  });

  describe("Static Methods", () => {
    it("should find or create extended user data", async () => {
      const userId = "new-user-1";
      const userData = {
        email: "newuser@example.com",
        provider: null, // Direct login
      };

      // First call should create user
      const user1 = await ExtendedUser.findOrCreateExtended(userId, userData);
      expect(user1.id).toBe(userId);
      expect(user1.email).toBe(userData.email);
      expect(user1.plan).toBe("trial");
      expect(user1.loginType).toBe("Direct");

      // Second call should return existing user
      const user2 = await ExtendedUser.findOrCreateExtended(userId, userData);
      expect(user2.id).toBe(user1.id);
      expect(user2._id.toString()).toBe(user1._id.toString());
    });

    it("should create SSO user when provider is present", async () => {
      const userId = "sso-user-1";
      const userData = {
        email: "ssouser@example.com",
        provider: "google",
      };

      const user = await ExtendedUser.findOrCreateExtended(userId, userData);
      expect(user.loginType).toBe("SSO");
    });

    it("should auto-reset usage if needed", async () => {
      // Create user with old reset date
      const user = new ExtendedUser({
        id: "reset-user",
        email: "reset@example.com",
        monthlyUsage: {
          uploads: 5,
          aiEdits: 8,
          resetDate: new Date(Date.now() - 32 * 24 * 60 * 60 * 1000), // 32 days ago
        },
      });
      await user.save();

      const resetUser = await ExtendedUser.autoResetUsageIfNeeded("reset-user");

      expect(resetUser?.monthlyUsage.uploads).toBe(0);
      expect(resetUser?.monthlyUsage.aiEdits).toBe(0);
    });

    it("should not reset usage if not needed", async () => {
      // Create user with recent reset date
      const user = new ExtendedUser({
        id: "no-reset-user",
        email: "noreset@example.com",
        monthlyUsage: {
          uploads: 5,
          aiEdits: 8,
          resetDate: new Date(), // Today
        },
      });
      await user.save();

      const noResetUser = await ExtendedUser.autoResetUsageIfNeeded(
        "no-reset-user"
      );

      expect(noResetUser?.monthlyUsage.uploads).toBe(5);
      expect(noResetUser?.monthlyUsage.aiEdits).toBe(8);
    });
  });

  describe("Schema Validation", () => {
    it("should require id and email fields", async () => {
      const user = new ExtendedUser({});

      await expect(user.save()).rejects.toThrow();
    });

    it("should validate plan enum values", async () => {
      const user = new ExtendedUser({
        id: "test-user",
        email: "test@example.com",
        plan: "invalid-plan" as any,
      });

      await expect(user.save()).rejects.toThrow();
    });

    it("should validate loginType enum values", async () => {
      const user = new ExtendedUser({
        id: "test-user",
        email: "test@example.com",
        loginType: "invalid-type" as any,
      });

      await expect(user.save()).rejects.toThrow();
    });

    it("should create unique index on id field", async () => {
      const user1 = new ExtendedUser({
        id: "duplicate-id",
        email: "user1@example.com",
      });
      await user1.save();

      const user2 = new ExtendedUser({
        id: "duplicate-id",
        email: "user2@example.com",
      });

      await expect(user2.save()).rejects.toThrow();
    });
  });
});
