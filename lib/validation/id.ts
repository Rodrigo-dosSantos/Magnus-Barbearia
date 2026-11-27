import { z } from "zod";

export const idSchema = z.string().uuid("Identificador inválido");
