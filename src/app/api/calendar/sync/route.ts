import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { getCalendarClient } from "@/lib/gmailClient";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bookingId } = await req.json();

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .eq("user_id", userId)
    .single();

  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (!booking.event_date) return NextResponse.json({ error: "Booking has no date" }, { status: 400 });

  let calendar;
  try {
    calendar = await getCalendarClient(userId);
  } catch {
    return NextResponse.json({ error: "Google Calendar not connected. Please connect Gmail first." }, { status: 400 });
  }

  // Build start/end datetime
  const startDate = booking.event_date;
  const startTime = booking.event_time ?? "09:00";
  const startDateTime = `${startDate}T${startTime}:00`;

  // Default 2-hour event
  const [h, m] = startTime.split(":").map(Number);
  const endH = String(h + 2).padStart(2, "0");
  const endDateTime = `${startDate}T${endH}:${String(m).padStart(2, "0")}:00`;

  const description = [
    booking.service_type ? `Service: ${booking.service_type}` : null,
    booking.client_email ? `Email: ${booking.client_email}` : null,
    booking.client_phone ? `Phone: ${booking.client_phone}` : null,
    booking.price ? `Price: $${booking.price}` : null,
    booking.deposit_amount
      ? `Deposit: $${booking.deposit_amount} (${booking.deposit_paid ? "paid" : "not paid"})`
      : null,
    booking.notes ? `Notes: ${booking.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const event = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: `${booking.client_name ?? "Client"} — ${booking.service_type ?? "Makeup"}`,
      description,
      location: booking.location ?? undefined,
      start: { dateTime: startDateTime, timeZone: "America/New_York" },
      end: { dateTime: endDateTime, timeZone: "America/New_York" },
    },
  });

  // Save the calendar event ID
  await supabase
    .from("bookings")
    .update({ google_calendar_event_id: event.data.id })
    .eq("id", bookingId);

  return NextResponse.json({ eventId: event.data.id, htmlLink: event.data.htmlLink });
}
