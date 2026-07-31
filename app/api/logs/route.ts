import { NextRequest, NextResponse } from "next/server";
import { getRecentLogs } from "@/lib/log";
import { isAdminRequest } from "@/lib/admin";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const allowed = await isAdminRequest(token);

  if (!allowed) {
    return NextResponse.json(
      { error: "No autorizado. Este panel requiere acceso de administrador." },
      { status: 403 }
    );
  }

  const logs = await getRecentLogs();
  return NextResponse.json({ logs });
}
