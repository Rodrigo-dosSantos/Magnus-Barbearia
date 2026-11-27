import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, sql } from "../db/index";
import { users } from "../db/schema";
import { hashPassword } from "../lib/password";

const [emailArg, password] = process.argv.slice(2);
const email = (emailArg ?? "").trim().toLowerCase();

if (!email || !password) {
  console.error("Uso: npm run tsx scripts/reset-password.ts <email> <nova-senha>");
  process.exit(1);
}

const [user] = await db
  .update(users)
  .set({
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
  })
  .where(eq(users.email, email))
  .returning();

if (!user) {
  console.error(`Usuário não encontrado: ${email}`);
  process.exit(1);
}

console.log(`Senha redefinida para ${user.email}. Troca obrigatória no próximo acesso.`);

await sql.end();
