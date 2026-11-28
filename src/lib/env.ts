/**
 * Centralized environment configuration.
 * All environment variables are read exclusively here — zero hardcoded fallbacks.
 * Uses lazy getters so static Next.js builds do not require runtime secrets at compile time.
 */

function requireServerEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
}

export const serverEnv = {
  get databaseUrl(): string {
    return requireServerEnv("DATABASE_URL");
  },
  get jwtSecret(): string {
    return requireServerEnv("JWT_SECRET");
  },
  get jwtExpiresIn(): string {
    return requireServerEnv("JWT_EXPIRES_IN");
  },
  get authCookieName(): string {
    return requireServerEnv("AUTH_COOKIE_NAME");
  },
  get demoShopEmail(): string {
    return requireServerEnv("DEMO_SHOP_EMAIL");
  },
  get demoShopPassword(): string {
    return requireServerEnv("DEMO_SHOP_PASSWORD");
  },
  get demoShopName(): string {
    return requireServerEnv("DEMO_SHOP_NAME");
  },
  get nodeEnv(): string {
    return process.env.NODE_ENV ?? "development";
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
};

export const publicEnv = {
  get appName(): string {
    const value = process.env.NEXT_PUBLIC_APP_NAME;
    if (!value || value.trim() === "") {
      throw new Error("Missing required environment variable: NEXT_PUBLIC_APP_NAME");
    }
    return value.trim();
  },
};
