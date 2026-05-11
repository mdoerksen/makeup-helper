import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BookingActions } from "./BookingActions";
import { IconDocument, IconPhoto } from "@/components/Icons";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId } = await auth();

  const { data: booking } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (!booking) notFound();

  const { data: contracts } = await supabase
    .from("contracts")
    .select("*")
    .eq("booking_id", id);

  const durationLabel = (() => {
    if (booking.duration_minutes) {
      const h = Math.floor(booking.duration_minutes / 60);
      const m = booking.duration_minutes % 60;
      return h > 0 ? `${h}h${m > 0 ? ` ${m}min` : ""}` : `${m}min`;
    }
    return null;
  })();

  const fields = [
    { label: "Client", value: booking.client_name },
    { label: "Email", value: booking.client_email },
    { label: "Phone", value: booking.client_phone },
    { label: "Service", value: booking.service_type },
    {
      label: "Date",
      value: booking.event_date
        ? new Date(booking.event_date + "T00:00:00").toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        : null,
    },
    { label: "Time", value: booking.event_time ? booking.event_time.slice(0, 5) : null },
    { label: "Duration", value: durationLabel },
    {
      label: "People",
      value: booking.num_people
        ? `${booking.num_people} people${booking.num_brides ? ` (${booking.num_brides} bride)` : ""}`
        : null,
    },
    { label: "Location", value: booking.location },
    { label: "Price", value: booking.price ? `$${booking.price}` : null },
    {
      label: "Deposit",
      value: booking.deposit_amount
        ? `$${booking.deposit_amount} — ${booking.deposit_paid ? "Paid ✓" : "Not paid"}`
        : null,
    },
    { label: "Notes", value: booking.notes },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/bookings" className="text-stone-400 hover:text-stone-700">
          ← 
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-stone-900">
            {booking.client_name ?? "Booking"}
          </h1>
          <p className="text-sm text-stone-500">{booking.service_type ?? "Service TBD"}</p>
        </div>
        <div className="ml-auto">
          <span
            className={`text-xs px-2 py-1 rounded-full font-medium ${
              booking.status === "confirmed"
                ? "bg-emerald-50 text-emerald-700"
                : booking.status === "pending"
                ? "bg-amber-50 text-amber-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {booking.status}
          </span>
        </div>
      </div>

      <div className="bg-white border border-stone-100 rounded-xl divide-y divide-stone-50">
        {fields.map((f) =>
          f.value ? (
            <div key={f.label} className="px-4 py-3 flex gap-3">
              <span className="text-xs text-stone-400 w-20 shrink-0 pt-0.5">{f.label}</span>
              <span className="text-sm text-stone-800">{f.value}</span>
            </div>
          ) : null
        )}
      </div>

      {contracts && contracts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-stone-400 uppercase tracking-wide font-medium">Contracts</p>
          {contracts.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-stone-100 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                {c.file_type === "pdf"
                  ? <IconDocument className="w-4 h-4 text-stone-400" />
                  : <IconPhoto className="w-4 h-4 text-stone-400" />}
                <span className="text-sm font-medium text-stone-800">{c.file_name}</span>
              </div>
              {c.extracted_data && (
                <div className="bg-stone-50 rounded-lg p-3 space-y-1">
                  {Object.entries(c.extracted_data as Record<string, unknown>).map(([k, v]) =>
                    v ? (
                      <div key={k} className="flex gap-2 text-xs">
                        <span className="text-stone-400 capitalize w-24 shrink-0">{k.replace(/_/g, " ")}</span>
                        <span className="text-stone-700">{String(v)}</span>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <BookingActions
        bookingId={booking.id}
        hasCalendarEvent={!!booking.google_calendar_event_id}
        currentStatus={booking.status}
      />
    </div>
  );
}
