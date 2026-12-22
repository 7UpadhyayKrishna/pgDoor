import { SignJWT, jwtVerify } from "jose";

function secret() {
  return new TextEncoder().encode(
    process.env.SESSION_SECRET ?? "dev-session-secret-pgdoor-local-only",
  );
}

export async function signAvailabilityToken(propertyId: string) {
  return new SignJWT({ purpose: "availability" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(propertyId)
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(secret());
}

export async function readAvailabilityToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.purpose !== "availability" || !payload.sub) return null;
    return payload.sub;
  } catch {
    return null;
  }
}
