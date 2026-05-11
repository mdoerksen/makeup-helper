import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ connected: false });

  const { data } = await supabase
    .from("user_tokens")
    .select("google_access_token")
    .eq("user_id", userId)
    .single();

  return NextResponse.json({ connected: !!data?.google_access_token });
}
