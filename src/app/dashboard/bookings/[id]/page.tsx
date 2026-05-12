import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BookingActions } from "./BookingActions";
import { IconDocument, IconPhoto } from "@/components/Icons";

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id }     = await params;
  const { userId } = await auth();

  const { data: booking } = await supabase
    .from("bookings").select("*").eq("id", id).eq("user_id", userId).single();
  if (!booking) notFound();

  const { data: contracts } = await supabase.from("contracts").select("*").eq("booking_id", id);

  const durationLabel = (() => {
    if (!booking.duration_minutes) return null;
    const h = Math.floor(booking.duration_minutes / 60);
    const m = booking.duration_minutes % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}min` : ""}` : `${m}min`;
  })();

  const fields = [
    { label: "Client",   value: booking.client_name },
    { label: "Email",    value: booking.client_email },
    { label: "Phone",    value: booking.client_phone },
    { label: "Service",  value: booking.service_type },
    {
      label: "Date",
      value: booking.event_date
        ? new Date(booking.event_date + "T00:00:00").toLocaleDateString("en-US", {
            weekday: "long", year: "numeric", month: "long", day: "numeric",
          })
        : null,
    },
    { label: "Time",     value: booking.event_time ? booking.event_time.slice(0, 5) : null },
    { label: "Duration", value: durationLabel },
    {
      label: "People",
      value: booking.num_people
        ? `${booking.num_people} people${booking.num_brides ? ` (${booking.num_brides} bride)` : ""}`
        : null,
    },
    { label: "Location", value: booking.location },
    { label: "Price",    value: booking.price ? `$${booking.price}` : null },
    {
      label: "Deposit",
      value: booking.deposit_amount
        ? `$${booking.deposit_amount} — ${booking.deposit_paid ? "Paid ✓" : "Not paid"}`
        : null,
    },
    { label: "Notes",    value: booking.notes },
  ];

  const badgeClass =
    booking.status === "confirmed" ? "k-badge k-badge-confirmed" :
    booking.status === "pending"   ? "k-badge k-badge-pending"   :
                                     "k-badge k-badge-cancelled";

  return (
    <div className="space-y-5 fade-up">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/bookings" className="text-sm k-teal hover:opacity-70 transition-opacity">←</Link>
        <div className="flex-1 min-w-0">
          <h1 className="font-pixel truncate" style={{ fontSize: "10px", color: "var(--text)" }}>
            {booking.client_name ?? "Booking"}
          </h1>
          <p className="text-xs k-muted mt-0.5">{booking.service_type ?? "Service TBD"}</p>
        </div>
        <span className={badgeClass}>{booking.status}</span>
      </div>

      <div className="k-card overflow-hidden divide-y" style={{ borderColor: "rgba(57,197,187,0.22)" }}>
        {fields.map((f) =>
          f.value ? (
            <div key={f.label} className="px-4 py-3 flex gap-3" style={{ borderBottom: "1px solid rgba(57,197,187,0.08)" }}>
              <span className="k-label w-20 shrink-0 pt-0.5">{f.label}</span>
              <span className="text-sm k-text">{f.value}</span>
            </div>
          ) : null
        )}
      </div>

      {contracts && contracts.length > 0 && (
        <div className="space-y-2">
          <p className="k-section-title">✦ the paperwork</p>
          {contracts.map((c) => (
            <div key={c.id} className="k-card p-4 space-y-2">
              <div className="flex items-center gap-2">
                {c.file_type === "pdf"
                  ? <IconDocument className="w-4 h-4 k-teal" />
                  : <IconPhoto    className="w-4 h-4 k-pink" />}
                <span className="text-sm font-medium k-text">{c.file_name}</span>
              </div>
              {c.extracted_data && (
                <div className="rounded-lg p-3 space-y-1" style={{ background: "rgba(57,197,187,0.05)" }}>
                  {Object.entries(c.extracted_data as Record<string, unknown>).map(([k, v]) =>
                    v ? (
                      <div key={k} className="flex gap-2 text-xs">
                        <span className="k-label w-24 shrink-0 capitalize">{k.replace(/_/g, " ")}</span>
                        <span className="k-muted">{String(v)}</span>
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
