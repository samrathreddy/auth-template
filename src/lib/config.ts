// Authentication configuration
export const authConfig = {
  secret: process.env.NEXTAUTH_SECRET!,
  baseURL: process.env.NEXTAUTH_URL!,
  publicURL: process.env.NEXT_PUBLIC_APP_URL!,
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  database: {
    uri: process.env.MONGODB_URI!,
  },
} as const;

// Plan limits configuration
export const planLimits = {
  trial: {
    uploads: 3,
    aiEdits: 10,
  },
  pro: {
    uploads: -1, // unlimited
    aiEdits: -1, // unlimited
  },
} as const;

// Validate required environment variables
export function validateConfig() {
  const required = ["NEXTAUTH_SECRET", "NEXTAUTH_URL", "MONGODB_URI"];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
}
