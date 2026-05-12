"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Booking } from "@/lib/supabase";
import { Pagination } from "@/components/Pagination";

const PER_PAGE = 15;

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmedPage, setConfirmedPage] = useState(1);
  const [pendingPage,   setPendingPage]   = useState(1);
  const [pastPage,      setPastPage]      = useState(1);

  useEffect(() => {
    fetch("/api/bookings").then((r) => r.json()).then((data) => {
      setBookings(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingConfirmed = bookings.filter(
    (b) => b.status === "confirmed" && b.event_date && new Date(b.event_date + "T00:00:00") >= today
  );
  const upcomingPending = bookings.filter(
    (b) => b.status !== "confirmed" && b.status !== "cancelled" && b.event_date && new Date(b.event_date + "T00:00:00") >= today
  );
  const past = bookings.filter(
    (b) => !b.event_date || new Date(b.event_date + "T00:00:00") < today
  ).reverse();

  const slice = (arr: Booking[], page: number) =>
    arr.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-6 fade-up">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-end gap-3">
          {/* Polaroid-style image frame */}
          <div className="k-img-frame shrink-0 select-none pointer-events-none" style={{ transform: "rotate(-3deg)" }}>
            <Image src="/miku-bunny.png" alt="" width={60} height={75} style={{ width: "60px", height: "auto", borderRadius: "0.4rem" }} priority sizes="60px" />
            <span className="k-img-frame-caption">lineup ✦</span>
          </div>
          <div>
            <h1 className="k-page-title">YOUR CLIENT LINEUP</h1>
            <p className="font-vt323 text-lg k-muted mt-0.5">
              {upcomingConfirmed.length + upcomingPending.length} upcoming · {bookings.length} total
            </p>
          </div>
        </div>
        <Link href="/dashboard/bookings/new" className="k-btn k-btn-xs font-medium shrink-0">+ Add</Link>
      </div>

      {loading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <div key={i} className="k-card h-16 animate-pulse" />)}
        </div>
      )}

      {!loading && upcomingConfirmed.length > 0 && (
        <section className="space-y-2">
          <p className="k-section-title">✦ locked in · {upcomingConfirmed.length}</p>
          {slice(upcomingConfirmed, confirmedPage).map((b) => <BookingRow key={b.id} b={b} />)}
          <Pagination page={confirmedPage} totalPages={Math.ceil(upcomingConfirmed.length / PER_PAGE)} onPageChange={setConfirmedPage} />
        </section>
      )}

      {!loading && upcomingPending.length > 0 && (
        <section className="space-y-2">
          <p className="k-section-title" style={{ color: "var(--amber)" }}>◈ waiting on a sign · {upcomingPending.length}</p>
          {slice(upcomingPending, pendingPage).map((b) => <BookingRow key={b.id} b={b} />)}
          <Pagination page={pendingPage} totalPages={Math.ceil(upcomingPending.length / PER_PAGE)} onPageChange={setPendingPage} />
        </section>
      )}

      {!loading && past.length > 0 && (
        <section className="space-y-2">
          <p className="k-section-title k-dim">○ that&apos;s a wrap · {past.length}</p>
          {slice(past, pastPage).map((b) => <BookingRow key={b.id} b={b} muted />)}
          <Pagination page={pastPage} totalPages={Math.ceil(past.length / PER_PAGE)} onPageChange={setPastPage} />
        </section>
      )}

      {!loading && bookings.length === 0 && (
        <div className="k-card text-center py-16 space-y-3">
          <p className="font-vt323 text-xl k-teal">clean slate bestie ✦</p>
          <p className="text-xs k-dim">Scan your Gmail inbox to import bookings automatically.</p>
          <Link href="/dashboard/inbox" className="inline-block mt-1 text-xs k-teal underline underline-offset-2">
            go to inbox →
          </Link>
        </div>
      )}
    </div>
  );
}

function BookingRow({ b, muted = false }: { b: Booking; muted?: boolean }) {
  const badgeClass =
    b.status === "confirmed" ? "k-badge k-badge-confirmed" :
    b.status === "pending"   ? "k-badge k-badge-pending"   :
                               "k-badge k-badge-cancelled";

  return (
    <Link href={`/dashboard/bookings/${b.id}`}>
      <div className={`k-card flex items-center gap-3 p-4 hover:opacity-80 transition-opacity ${muted ? "opacity-50" : ""}`}>
        <div className="k-card w-10 h-10 flex flex-col items-center justify-center shrink-0" style={{ padding: 0, borderRadius: "0.5rem" }}>
          <span className="text-[10px] font-semibold leading-none uppercase k-dim">
            {b.event_date ? new Date(b.event_date + "T00:00:00").toLocaleDateString("en-US", { month: "short" }) : "—"}
          </span>
          <span className="text-sm font-bold leading-none k-text">
            {b.event_date ? new Date(b.event_date + "T00:00:00").getDate() : ""}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium k-text truncate">{b.client_name ?? "Unknown client"}</p>
          {b.service_type ? (
            <span className="font-vt323 text-sm" style={{ color: "var(--teal)", opacity: 0.8 }}>
              #{b.service_type.toLowerCase().replace(/\s+/g, "")}
            </span>
          ) : (
            <span className="text-xs k-dim">#servicetbd</span>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={badgeClass}>{b.status}</span>
          {b.price && <span className="text-xs k-dim">${b.price}</span>}
        </div>
      </div>
    </Link>
  );
}
