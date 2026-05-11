import { auth } from "@clerk/nextjs/server";
import { getOAuthClient } from "@/lib/google";
import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.redirect(new URL("/sign-in", req.url));

  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/dashboard/inbox?error=no_code", req.url));

  try {
    const client = getOAuthClient();
    const { tokens } = await client.getToken(code);

    await supabase.from("user_tokens").upsert({
      user_id: userId,
      google_access_token: tokens.access_token,
      google_refresh_token: tokens.refresh_token,
      google_token_expiry: tokens.expiry_date,
    });
  } catch (e) {
    console.error("Google OAuth error:", e);
    return NextResponse.redirect(new URL("/dashboard/inbox?error=oauth_failed", req.url));
  }

  return NextResponse.redirect(new URL("/dashboard/inbox?connected=true", req.url));
}
