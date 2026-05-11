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
  if (!booking.event_date) return NextResponse.json({ error: "Booking has no date set yet. Please add a date first." }, { status: 400 });

  let calendar;
  try {
    calendar = await getCalendarClient(userId);
  } catch {
    return NextResponse.json({ error: "Google Calendar not connected. Please connect Gmail first." }, { status: 400 });
  }

  // Build start/end datetime — strip to HH:MM only to avoid double-seconds
  const startDate = booking.event_date;
  const rawTime = booking.event_time ?? "09:00";
  const [h, m] = rawTime.split(":").map(Number);
  const startTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const startDateTime = `${startDate}T${startTime}:00`;

  // Use stored duration if available, otherwise calculate from people count, default 60 min
  let durationMinutes = booking.duration_minutes ?? 60;
  if (!booking.duration_minutes && booking.num_people) {
    const brides = booking.num_brides ?? 0;
    const others = booking.num_people - brides;
    durationMinutes = brides * 60 + others * 45;
  }

  const totalMinutes = m + durationMinutes;
  const endH = String(h + Math.floor(totalMinutes / 60)).padStart(2, "0");
  const endM = String(totalMinutes % 60).padStart(2, "0");
  const endDateTime = `${startDate}T${endH}:${endM}:00`;

  const eventBody = {
      summary: `${booking.client_name ?? "Client"}${booking.service_type ? ` — ${booking.service_type}` : " — Makeup"}`,
    description: [
      booking.service_type ? `Service: ${booking.service_type}` : null,
      booking.num_people ? `People: ${booking.num_people}${booking.num_brides ? ` (including ${booking.num_brides} bride)` : ""}` : null,
      `Duration: ${durationMinutes} min`,
      booking.client_email ? `Email: ${booking.client_email}` : null,
      booking.client_phone ? `Phone: ${booking.client_phone}` : null,
      booking.price ? `Price: $${booking.price}` : null,
      booking.deposit_amount
        ? `Deposit: $${booking.deposit_amount} (${booking.deposit_paid ? "paid" : "not paid"})`
        : null,
      booking.notes ? `Notes: ${booking.notes}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
    location: booking.location ?? undefined,
    start: { dateTime: startDateTime, timeZone: "America/New_York" },
    end: { dateTime: endDateTime, timeZone: "America/New_York" },
  };

  const existingEventId = booking.google_calendar_event_id;
  let eventId: string;
  let htmlLink: string | null | undefined;
  let action: "updated" | "created";

  if (existingEventId) {
    // Check if the event still exists in Google Calendar before trying to update
    try {
      await calendar.events.get({ calendarId: "primary", eventId: existingEventId });

      // Event exists — update it in place, no duplicate
      const updated = await calendar.events.update({
        calendarId: "primary",
        eventId: existingEventId,
        requestBody: eventBody,
      });
      eventId = updated.data.id!;
      htmlLink = updated.data.htmlLink;
      action = "updated";
    } catch {
      // Event was deleted from Google Calendar — create a fresh one
      const created = await calendar.events.insert({
        calendarId: "primary",
        requestBody: eventBody,
      });
      eventId = created.data.id!;
      htmlLink = created.data.htmlLink;
      action = "created";

      await supabase
        .from("bookings")
        .update({ google_calendar_event_id: eventId })
        .eq("id", bookingId);
    }
  } else {
    // First time syncing this booking — create a new event
    const created = await calendar.events.insert({
      calendarId: "primary",
      requestBody: eventBody,
    });
    eventId = created.data.id!;
    htmlLink = created.data.htmlLink;
    action = "created";

    await supabase
      .from("bookings")
      .update({ google_calendar_event_id: eventId })
      .eq("id", bookingId);
  }

  return NextResponse.json({ eventId, htmlLink, action });
}
