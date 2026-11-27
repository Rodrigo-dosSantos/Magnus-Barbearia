import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/password";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "BARBER";
  barberId: string | null;
  mustChangePassword: boolean;
};

export function clientIpFromHeaders(headerList: Headers): string {
  return (
    headerList.get("x-real-ip") ||
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

export async function authenticateCredentials(
  credentials: { email?: unknown; password?: unknown } | undefined,
  requestHeaders: Headers,
): Promise<AuthUser | null> {
  const email =
    typeof credentials?.email === "string"
      ? credentials.email.trim().toLowerCase()
      : "";
  const password =
    typeof credentials?.password === "string" ? credentials.password : "";

  if (!email || !password) {
    return null;
  }

  // Aplica o limite no próprio authorize para cobrir também o callback público
  // do Auth.js, não só a server action de login.
  const ip = clientIpFromHeaders(requestHeaders);
  const allowed = await checkRateLimit(`login:${ip}:${email}`, 5, 15 * 60);

  if (!allowed) {
    return null;
  }

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.active, true)))
    .limit(1);

  if (!user) {
    return null;
  }

  const valid = await verifyPassword(password, user.passwordHash);

  if (!valid) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    barberId: user.barberId,
    mustChangePassword: user.mustChangePassword,
  };
}
