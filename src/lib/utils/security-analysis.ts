import { IUserSession } from "../models/session";

export interface SecurityAnalysis {
  isSuspicious: boolean;
  reasons: string[];
  riskLevel: "low" | "medium" | "high";
}

export function analyzeSuspiciousActivity(
  newSession: Partial<IUserSession>,
  existingSessions: IUserSession[]
): SecurityAnalysis {
  const reasons: string[] = [];
  let riskLevel: "low" | "medium" | "high" = "low";

  // Check for multiple simultaneous sessions from different locations
  const activeSessions = existingSessions.filter((s) => s.isActive);
  const uniqueCountries = new Set(
    activeSessions.map((s) => s.location?.country).filter(Boolean)
  );

  if (newSession.location?.country && uniqueCountries.size > 0) {
    const hasNewCountry = !uniqueCountries.has(newSession.location.country);
    if (hasNewCountry && uniqueCountries.size >= 1) {
      reasons.push("Login from new geographic location");
      riskLevel = "medium";
    }
  }

  // Check for rapid successive logins from different IPs
  const recentSessions = activeSessions.filter(
    (s) => s.loginTimestamp > new Date(Date.now() - 60 * 60 * 1000) // last hour
  );

  const uniqueIPs = new Set(recentSessions.map((s) => s.ipAddress));
  if (
    newSession.ipAddress &&
    uniqueIPs.size > 0 &&
    !uniqueIPs.has(newSession.ipAddress)
  ) {
    if (recentSessions.length >= 3) {
      reasons.push("Multiple rapid logins from different IP addresses");
      riskLevel = "high";
    }
  }

  // Check for unusual device/browser combinations
  const deviceFingerprints = activeSessions.map(
    (s) => `${s.deviceInfo.browser}-${s.deviceInfo.os}-${s.deviceInfo.device}`
  );

  const newFingerprint = newSession.deviceInfo
    ? `${newSession.deviceInfo.browser}-${newSession.deviceInfo.os}-${newSession.deviceInfo.device}`
    : "";

  if (newFingerprint && !deviceFingerprints.includes(newFingerprint)) {
    const hasMultipleDevices = new Set(deviceFingerprints).size >= 2;
    if (hasMultipleDevices) {
      reasons.push("Login from new device type");
      if (riskLevel === "low") riskLevel = "medium";
    }
  }

  // Check for too many active sessions
  if (activeSessions.length >= 5) {
    reasons.push("Unusually high number of active sessions");
    riskLevel = "high";
  }

  // Check for suspicious user agents
  const userAgent = newSession.deviceInfo?.userAgent?.toLowerCase() || "";
  const suspiciousPatterns = [
    "bot",
    "crawler",
    "spider",
    "scraper",
    "automated",
    "headless",
  ];

  if (suspiciousPatterns.some((pattern) => userAgent.includes(pattern))) {
    reasons.push("Suspicious user agent detected");
    riskLevel = "high";
  }

  return {
    isSuspicious: reasons.length > 0,
    reasons,
    riskLevel,
  };
}

export function shouldRequireReauth(analysis: SecurityAnalysis): boolean {
  return (
    analysis.riskLevel === "high" ||
    analysis.reasons.includes(
      "Multiple rapid logins from different IP addresses"
    )
  );
}

export function generateSecurityAlert(
  userId: string,
  analysis: SecurityAnalysis,
  sessionInfo: Partial<IUserSession>
): string {
  const location = sessionInfo.location
    ? `${sessionInfo.location.city}, ${sessionInfo.location.country}`
    : "Unknown location";

  const device = sessionInfo.deviceInfo
    ? `${sessionInfo.deviceInfo.browser} on ${sessionInfo.deviceInfo.os}`
    : "Unknown device";

  return `Security Alert: ${analysis.reasons.join(
    ", "
  )} - Login from ${location} using ${device} (IP: ${sessionInfo.ipAddress})`;
}
