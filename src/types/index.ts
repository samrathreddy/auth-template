// Base types from BetterAuth
export interface BetterAuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  image?: string;
}

export interface BetterAuthSession {
  id: string;
  userId: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

// Extended User type with additional fields
export interface User extends BetterAuthUser {
  plan?: "trial" | "pro";
  welcomeCardShown?: boolean;
  monthlyUsage?: {
    uploads: number;
    aiEdits: number;
    resetDate: Date;
  };
  isDeleted?: boolean;
  activeSessions?: UserSession[];
  loginType?: "SSO" | "Direct";
}

// Session information for user management
export interface UserSession {
  id: string;
  deviceInfo: string;
  ipAddress: string;
  loginTimestamp: Date;
  lastActivity: Date;
  isCurrentSession: boolean;
}

// Extended Session type
export interface Session extends BetterAuthSession {
  user: User;
}

// Auth session response from BetterAuth
export interface AuthSessionResponse {
  user: BetterAuthUser;
  session: BetterAuthSession;
}

// Authentication state for React components
export interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isPro: boolean;
  isTrial: boolean;
}

// API Response types
export interface AuthResponse {
  success: boolean;
  message?: string;
  user?: User;
  session?: Session;
  error?: string;
}

// Plan limits
export interface PlanLimits {
  uploads: number; // -1 for unlimited
  aiEdits: number; // -1 for unlimited
}

// Usage tracking
export interface UsageStats {
  uploads: {
    current: number;
    limit: number;
    remaining: number;
  };
  aiEdits: {
    current: number;
    limit: number;
    remaining: number;
  };
  resetDate: Date;
}
