"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type Booking = {
  id: string;
  client_name: string | null;
  service_type: string | null;
  event_date: string | null;
  price: number | null;
  deposit_amount: number | null;
  deposit_paid: boolean;
  status: string;
};

export default function DepositsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unpaid" | "paid">("unpaid");

  useEffect(() => {
    fetch("/api/bookings")
      .then((r) => r.json())
      .then((data) => {
        setBookings(Array.isArray(data) ? data.filter((b: Booking) => b.status === "confirmed") : []);
        setLoading(false);
      });
  }, []);

  async function toggleDeposit(id: string, currentValue: boolean) {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, deposit_paid: !currentValue } : b))
    );
    await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deposit_paid: !currentValue }),
    });
  }

  const filtered = bookings.filter((b) => {
    if (filter === "paid") return b.deposit_paid;
    if (filter === "unpaid") return !b.deposit_paid;
    return true;
  });

  const paidCount = bookings.filter((b) => b.deposit_paid).length;
  const unpaidCount = bookings.filter((b) => !b.deposit_paid).length;

  function formatDate(d: string | null) {
    if (!d) return "TBD";
    return new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Deposits</h1>
        <p className="text-stone-500 text-sm mt-0.5">Track which confirmed clients have paid.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-stone-100 rounded-xl p-4 text-center">
          <p className="text-2xl font-semibold text-emerald-600">{paidCount}</p>
          <p className="text-xs text-stone-400 mt-0.5">Deposits received</p>
        </div>
        <div className="bg-white border border-stone-100 rounded-xl p-4 text-center">
          <p className="text-2xl font-semibold text-amber-500">{unpaidCount}</p>
          <p className="text-xs text-stone-400 mt-0.5">Still outstanding</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(["unpaid", "paid", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
              filter === f
                ? "bg-stone-900 text-white"
                : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
            }`}
          >
            {f === "unpaid" ? `Outstanding (${unpaidCount})` : f === "paid" ? `Paid (${paidCount})` : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-stone-400 text-center py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-stone-400">
          <p className="text-3xl mb-3">💰</p>
          <p className="text-sm font-medium text-stone-600">
            {filter === "paid" ? "No deposits marked as paid yet" : "All deposits received!"}
          </p>
          {bookings.length === 0 && (
            <Link href="/dashboard/inbox" className="inline-block mt-3 text-xs text-stone-900 underline underline-offset-2">
              Extract bookings from inbox first →
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-stone-100 rounded-xl p-4 flex items-center gap-3"
            >
              {/* Checkbox */}
              <button
                onClick={() => toggleDeposit(b.id, b.deposit_paid)}
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  b.deposit_paid
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-stone-300 hover:border-stone-400"
                }`}
              >
                {b.deposit_paid && (
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${b.deposit_paid ? "text-stone-400 line-through" : "text-stone-900"}`}>
                  {b.client_name ?? "Unknown client"}
                </p>
                <p className="text-xs text-stone-400 truncate">
                  {b.service_type ?? "Service TBD"} · {formatDate(b.event_date)}
                </p>
              </div>

              {/* Amount */}
              <div className="text-right shrink-0">
                {b.deposit_amount ? (
                  <p className={`text-sm font-medium ${b.deposit_paid ? "text-emerald-600" : "text-amber-600"}`}>
                    ${b.deposit_amount}
                  </p>
                ) : b.price ? (
                  <p className="text-xs text-stone-300">no deposit set</p>
                ) : null}
                <Link href={`/dashboard/bookings/${b.id}`} className="text-xs text-stone-300 hover:text-stone-500">
                  view →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
