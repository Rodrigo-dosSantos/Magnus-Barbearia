import { NextResponse, type NextRequest } from "next/server";
import { expireAllStalePending } from "@/lib/booking/sweep";
import { isAuthorizedCron } from "@/lib/cron";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authorized = isAuthorizedCron(
    request.headers.get("authorization"),
    process.env.CRON_SECRET,
  );

  if (!authorized) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const expired = await expireAllStalePending();

  return NextResponse.json(
    { expired },
    { headers: { "cache-control": "no-store" } },
  );
}
