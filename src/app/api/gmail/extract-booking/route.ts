import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a booking assistant for a makeup artist. Extract booking details from the email thread.

Return a JSON object with these fields (use null for anything not found):
{
  "client_name": string | null,
  "client_email": string | null,
  "client_phone": string | null,
  "service_type": string | null,
  "event_date": string | null,     // ISO format: YYYY-MM-DD
  "event_time": string | null,     // 24h format: HH:MM
  "location": string | null,
  "price": string | null,
  "deposit_amount": string | null,
  "notes": string | null
}

Only return valid JSON.`;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { threadId } = await req.json();

  const { data: thread } = await supabase
    .from("email_threads")
    .select("*")
    .eq("id", threadId)
    .eq("user_id", userId)
    .single();

  if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });

  const emailContent = `Subject: ${thread.subject}\nFrom: ${thread.from_name} <${thread.from_email}>\n\n${thread.body ?? thread.snippet}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: emailContent },
    ],
    response_format: { type: "json_object" },
  });

  const extracted = JSON.parse(completion.choices[0].message.content ?? "{}");

  // Create booking
  const { data: booking } = await supabase
    .from("bookings")
    .insert({
      user_id: userId,
      client_name: extracted.client_name,
      client_email: extracted.client_email ?? thread.from_email,
      client_phone: extracted.client_phone,
      service_type: extracted.service_type,
      event_date: extracted.event_date,
      event_time: extracted.event_time,
      location: extracted.location,
      price: extracted.price ? parseFloat(extracted.price) : null,
      deposit_amount: extracted.deposit_amount ? parseFloat(extracted.deposit_amount) : null,
      notes: extracted.notes,
      status: "confirmed",
      gmail_thread_id: thread.gmail_thread_id,
    })
    .select()
    .single();

  if (booking) {
    await supabase
      .from("email_threads")
      .update({ booking_id: booking.id })
      .eq("id", threadId);
  }

  return NextResponse.json({ booking, extracted });
}
