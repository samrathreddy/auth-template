import { headers } from "next/headers";

export interface DeviceInfo {
  userAgent: string;
  browser: string;
  os: string;
  device: string;
}

export function parseUserAgent(userAgent: string): DeviceInfo {
  const ua = userAgent.toLowerCase();

  // Browser detection
  let browser = "Unknown";
  if (ua.includes("chrome") && !ua.includes("edg")) browser = "Chrome";
  else if (ua.includes("firefox")) browser = "Firefox";
  else if (ua.includes("safari") && !ua.includes("chrome")) browser = "Safari";
  else if (ua.includes("edg")) browser = "Edge";
  else if (ua.includes("opera")) browser = "Opera";

  // OS detection
  let os = "Unknown";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("mac")) os = "macOS";
  else if (ua.includes("linux")) os = "Linux";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("ios") || ua.includes("iphone") || ua.includes("ipad"))
    os = "iOS";

  // Device type detection
  let device = "Desktop";
  if (ua.includes("mobile") || ua.includes("android")) device = "Mobile";
  else if (ua.includes("tablet") || ua.includes("ipad")) device = "Tablet";

  return {
    userAgent,
    browser,
    os,
    device,
  };
}

export function getClientIP(request: Request): string {
  const headersList = headers();

  // Check various headers for client IP
  const xForwardedFor = headersList.get("x-forwarded-for");
  const xRealIP = headersList.get("x-real-ip");
  const cfConnectingIP = headersList.get("cf-connecting-ip");

  if (xForwardedFor) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return xForwardedFor.split(",")[0].trim();
  }

  if (xRealIP) return xRealIP;
  if (cfConnectingIP) return cfConnectingIP;

  // Fallback to connection remote address
  return "127.0.0.1"; // localhost fallback
}

export async function getLocationFromIP(ip: string): Promise<{
  country?: string;
  city?: string;
  region?: string;
} | null> {
  // Skip location lookup for localhost/private IPs
  if (ip === "127.0.0.1" || ip.startsWith("192.168.") || ip.startsWith("10.")) {
    return null;
  }

  try {
    // Using a free IP geolocation service
    const response = await fetch(
      `http://ip-api.com/json/${ip}?fields=country,city,regionName`
    );
    if (!response.ok) return null;

    const data = await response.json();
    return {
      country: data.country,
      city: data.city,
      region: data.regionName,
    };
  } catch (error) {
    console.error("Failed to get location from IP:", error);
    return null;
  }
}
