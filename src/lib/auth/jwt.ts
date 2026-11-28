import { SignJWT, jwtVerify } from "jose";
import { serverEnv } from "@/lib/env";

export interface SessionPayload {
  userId: string;
  shopId: string;
  shopName: string;
  email: string;
  isDemoSeed: boolean;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(serverEnv.jwtSecret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    shopId: payload.shopId,
    shopName: payload.shopName,
    email: payload.email,
    isDemoSeed: payload.isDemoSeed,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(serverEnv.jwtExpiresIn)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token || token.trim() === "") return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.shopId !== "string" ||
      typeof payload.shopName !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      shopId: payload.shopId,
      shopName: payload.shopName,
      email: payload.email,
      isDemoSeed: Boolean(payload.isDemoSeed),
    };
  } catch {
    return null;
  }
}
