import { z } from "zod";

export const httpUrlSchema = z
  .string()
  .trim()
  .url("URL inválida")
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "Use uma URL http(s)",
  );
