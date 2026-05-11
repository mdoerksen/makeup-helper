import { auth } from "@clerk/nextjs/server";
import { getAuthUrl } from "@/lib/google";
import { NextResponse } from "next/server";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = getAuthUrl();
  return NextResponse.json({ url });
}
