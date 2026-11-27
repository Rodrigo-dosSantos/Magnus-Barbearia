import "dotenv/config";
import { sql } from "../db/index";
import { seedCore } from "../lib/seed";

const email = (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
const password = process.env.OWNER_PASSWORD ?? "";

if (!email || !password) {
  throw new Error("OWNER_EMAIL e OWNER_PASSWORD são obrigatórios no seed");
}

const result = await seedCore({
  email,
  password,
  shopWhatsapp: process.env.SHOP_WHATSAPP,
});

console.log(
  `Seed concluído. Dono: ${result.email} (${
    result.created ? "criado" : "senha preservada"
  }).`,
);

await sql.end();
