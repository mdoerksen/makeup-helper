"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

type Booking = {
  id: string; client_name: string | null; service_type: string | null;
  event_date: string | null; price: number | null; deposit_amount: number | null;
  deposit_paid: boolean; status: string;
};

export default function DepositsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState<"all" | "unpaid" | "paid">("unpaid");

  useEffect(() => {
    fetch("/api/bookings").then((r) => r.json()).then((data) => {
      setBookings(Array.isArray(data) ? data.filter((b: Booking) => b.status === "confirmed") : []);
      setLoading(false);
    });
  }, []);

  async function toggleDeposit(id: string, current: boolean) {
    setBookings((prev) => prev.map((b) => b.id === id ? { ...b, deposit_paid: !current } : b));
    await fetch(`/api/bookings/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deposit_paid: !current }),
    });
  }

  const paidCount   = bookings.filter((b) =>  b.deposit_paid).length;
  const unpaidCount = bookings.filter((b) => !b.deposit_paid).length;
  const filtered    = bookings.filter((b) =>
    filter === "paid" ? b.deposit_paid : filter === "unpaid" ? !b.deposit_paid : true
  );

  const fmt = (d: string | null) =>
    d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "TBD";

  const tabs = [
    { key: "unpaid", label: `outstanding (${unpaidCount})` },
    { key: "paid",   label: `paid (${paidCount})`          },
    { key: "all",    label: "all"                          },
  ] as const;

  return (
    <div className="space-y-6 fade-up">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="k-page-title">THE BAG CHECK ✦</h1>
          <p className="font-vt323 text-lg k-muted mt-0.5">who has paid and who... hasn&apos;t</p>
        </div>
        <div className="k-img-frame shrink-0 select-none pointer-events-none" style={{ transform: "rotate(2deg)" }}>
          <Image src="/kawaii-girl.png" alt="" width={52} height={72} style={{ width: "52px", height: "auto", borderRadius: "0.4rem" }} priority sizes="52px" />
          <span className="k-img-frame-caption">the bag ♡</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="k-card p-4 text-center">
          <p className="text-2xl font-semibold" style={{ color: "var(--green)" }}>{paidCount}</p>
          <p className="text-xs k-dim mt-0.5">deposits received</p>
        </div>
        <div className="k-card p-4 text-center">
          <p className="text-2xl font-semibold" style={{ color: "var(--amber)" }}>{unpaidCount}</p>
          <p className="text-xs k-dim mt-0.5">still outstanding</p>
        </div>
      </div>

      <div className="flex gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
              filter === t.key ? "k-tab-active" : "k-tab-inactive"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm k-dim text-center py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="k-card text-center py-12 space-y-2">
          <p className="font-vt323 text-xl k-teal">
            {filter === "paid" ? "no deposits marked paid yet ✦" : "all deposits received! ✦"}
          </p>
          {bookings.length === 0 && (
            <Link href="/dashboard/inbox" className="inline-block mt-2 text-xs k-teal underline underline-offset-2">
              Extract bookings from inbox first →
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((b) => (
            <div key={b.id} className="k-card p-4 flex items-center gap-3">
              <button
                onClick={() => toggleDeposit(b.id, b.deposit_paid)}
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all"
                style={b.deposit_paid
                  ? { background: "var(--green)", border: "2px solid var(--green)" }
                  : { border: "2px solid rgba(57,197,187,0.4)", background: "transparent" }}
              >
                {b.deposit_paid && (
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${b.deposit_paid ? "k-dim line-through" : "k-text"}`}>
                  {b.client_name ?? "Unknown client"}
                </p>
                <p className="text-xs k-dim truncate">{b.service_type ?? "Service TBD"} · {fmt(b.event_date)}</p>
              </div>

              <div className="text-right shrink-0">
                {b.deposit_amount ? (
                  <p className="text-sm font-medium" style={{ color: b.deposit_paid ? "var(--green)" : "var(--amber)" }}>
                    ${b.deposit_amount}
                  </p>
                ) : b.price ? (
                  <p className="text-xs k-dim">no deposit set</p>
                ) : null}
                <Link href={`/dashboard/bookings/${b.id}`} className="text-xs k-dim hover:k-teal">view →</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
