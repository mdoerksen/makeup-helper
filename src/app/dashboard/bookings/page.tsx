"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Booking } from "@/lib/supabase";
import { Pagination } from "@/components/Pagination";

const PER_PAGE = 15;

function statusColor(status: Booking["status"]) {
  if (status === "confirmed") return "bg-emerald-50 text-emerald-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmedPage, setConfirmedPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const [pastPage, setPastPage] = useState(1);

  useEffect(() => {
    fetch("/api/bookings")
      .then((r) => r.json())
      .then((data) => { setBookings(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingConfirmed = bookings.filter(
    (b) => b.status === "confirmed" && b.event_date && new Date(b.event_date + "T00:00:00") >= today
  );
  const upcomingPending = bookings.filter(
    (b) => b.status !== "confirmed" && b.status !== "cancelled" && b.event_date && new Date(b.event_date + "T00:00:00") >= today
  );
  const past = bookings
    .filter((b) => !b.event_date || new Date(b.event_date + "T00:00:00") < today)
    .reverse();

  const confirmedPages = Math.ceil(upcomingConfirmed.length / PER_PAGE);
  const pendingPages = Math.ceil(upcomingPending.length / PER_PAGE);
  const pastPages = Math.ceil(past.length / PER_PAGE);

  const confirmedSlice = upcomingConfirmed.slice((confirmedPage - 1) * PER_PAGE, confirmedPage * PER_PAGE);
  const pendingSlice = upcomingPending.slice((pendingPage - 1) * PER_PAGE, pendingPage * PER_PAGE);
  const pastSlice = past.slice((pastPage - 1) * PER_PAGE, pastPage * PER_PAGE);

  const totalUpcoming = upcomingConfirmed.length + upcomingPending.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Bookings</h1>
          <p className="text-stone-400 text-sm">{totalUpcoming} upcoming · {bookings.length} total</p>
        </div>
        <Link
          href="/dashboard/bookings/new"
          className="bg-stone-900 text-white text-sm px-4 py-2 rounded-lg hover:bg-stone-800 transition-colors"
        >
          + Add
        </Link>
      </div>

      {loading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white border border-stone-100 rounded-xl p-4 h-16 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && upcomingConfirmed.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs text-emerald-600 uppercase tracking-widest font-medium">
            Confirmed · {upcomingConfirmed.length}
          </p>
          {confirmedSlice.map((b) => (
            <BookingRow key={b.id} b={b} statusColor={statusColor} />
          ))}
          <Pagination page={confirmedPage} totalPages={confirmedPages} onPageChange={setConfirmedPage} />
        </section>
      )}

      {!loading && upcomingPending.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs text-amber-600 uppercase tracking-widest font-medium">
            Pending · {upcomingPending.length}
          </p>
          {pendingSlice.map((b) => (
            <BookingRow key={b.id} b={b} statusColor={statusColor} />
          ))}
          <Pagination page={pendingPage} totalPages={pendingPages} onPageChange={setPendingPage} />
        </section>
      )}

      {!loading && past.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs text-stone-400 uppercase tracking-widest font-medium">
            Past · {past.length}
          </p>
          {pastSlice.map((b) => (
            <BookingRow key={b.id} b={b} statusColor={statusColor} muted />
          ))}
          <Pagination page={pastPage} totalPages={pastPages} onPageChange={setPastPage} />
        </section>
      )}

      {!loading && bookings.length === 0 && (
        <div className="text-center py-16 space-y-2">
          <p className="text-sm font-medium text-stone-600">No bookings yet</p>
          <p className="text-xs text-stone-400">Scan your Gmail inbox to import them automatically.</p>
          <Link href="/dashboard/inbox" className="inline-block mt-2 text-sm text-stone-900 underline underline-offset-2">
            Go to inbox →
          </Link>
        </div>
      )}
    </div>
  );
}

function BookingRow({
  b,
  statusColor,
  muted = false,
}: {
  b: Booking;
  statusColor: (s: Booking["status"]) => string;
  muted?: boolean;
}) {
  return (
    <Link href={`/dashboard/bookings/${b.id}`}>
      <div className={`bg-white border border-stone-100 rounded-xl p-4 flex items-center gap-3 hover:bg-stone-50 transition-colors ${muted ? "opacity-50" : ""}`}>
        <div className="w-10 h-10 rounded-lg bg-stone-50 border border-stone-100 flex flex-col items-center justify-center shrink-0">
          <span className="text-[10px] font-semibold text-stone-500 leading-none uppercase">
            {b.event_date
              ? new Date(b.event_date + "T00:00:00").toLocaleDateString("en-US", { month: "short" })
              : "—"}
          </span>
          <span className="text-sm font-bold text-stone-900 leading-none">
            {b.event_date ? new Date(b.event_date + "T00:00:00").getDate() : ""}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-stone-900 truncate">{b.client_name ?? "Unknown client"}</p>
          <p className="text-xs text-stone-400 truncate">{b.service_type ?? "Service TBD"}</p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(b.status)}`}>
            {b.status}
          </span>
          {b.price && <span className="text-xs text-stone-400">${b.price}</span>}
        </div>
      </div>
    </Link>
  );
}
