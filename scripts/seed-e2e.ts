import "dotenv/config";
import { sql } from "../db/index";

const [existing] = await sql`
  SELECT id FROM services WHERE active = true LIMIT 1
`;

if (!existing) {
  await sql`
    INSERT INTO services (name, description, price_cents, duration_min, kind, active)
    VALUES ('Corte', 'Corte na tesoura e máquina.', 4500, 30, 'INDIVIDUAL', true)
  `;
  console.log("Serviço de E2E criado.");
} else {
  console.log("Serviço ativo já existe para o E2E.");
}

await sql.end();
