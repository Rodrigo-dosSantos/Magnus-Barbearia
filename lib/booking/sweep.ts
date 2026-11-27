import { db } from "@/db";
import { expireStalePending } from "./expire";

export async function expireAllStalePending(now = new Date()): Promise<number> {
  return db.transaction((tx) => expireStalePending(tx, null, now));
}
