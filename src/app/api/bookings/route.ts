import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

    const { data, error } = await supabase
    .from("bookings")
    .insert({
      user_id: userId,
      client_name: body.client_name || null,
      client_email: body.client_email || null,
      client_phone: body.client_phone || null,
      service_type: body.service_type || null,
      event_date: body.event_date || null,
      event_time: body.event_time || null,
      location: body.location || null,
      price: body.price ? parseFloat(body.price) : null,
      deposit_paid: body.deposit_paid ?? false,
      deposit_amount: body.deposit_amount ? parseFloat(body.deposit_amount) : null,
      notes: body.notes || null,
      status: body.status ?? "confirmed",
      gmail_thread_id: body.gmail_thread_id || null,
      num_people: body.num_people ? parseInt(body.num_people) : null,
      num_brides: body.num_brides ? parseInt(body.num_brides) : null,
      duration_minutes: body.duration_minutes ? parseInt(body.duration_minutes) : null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("user_id", userId)
    .order("event_date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
  });
}
