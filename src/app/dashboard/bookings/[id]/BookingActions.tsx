"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BookingActions({
  bookingId, hasCalendarEvent, currentStatus,
}: {
  bookingId: string;
  hasCalendarEvent: boolean;
  currentStatus: string;
}) {
  const router = useRouter();
  const [syncing,        setSyncing]        = useState(false);
  const [result,         setResult]         = useState<{ action: "created" | "updated"; htmlLink?: string } | null>(null);
  const [error,          setError]          = useState<string | null>(null);
  const [status,         setStatus]         = useState(currentStatus);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  async function syncToCalendar() {
    setSyncing(true); setError(null);
    try {
      const res  = await fetch("/api/calendar/sync", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to sync");
      setResult({ action: data.action, htmlLink: data.htmlLink });
      if (status === "pending") await updateStatus("confirmed");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSyncing(false);
    }
  }

  async function updateStatus(newStatus: string) {
    setUpdatingStatus(true);
    try {
      await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      setStatus(newStatus);
      router.refresh();
    } finally {
      setUpdatingStatus(false);
    }
  }

  const statusOptions = [
    { value: "confirmed", label: "Confirmed", activeClass: "k-badge-confirmed" },
    { value: "pending",   label: "Pending",   activeClass: "k-badge-pending"   },
    { value: "cancelled", label: "Cancelled", activeClass: "k-badge-cancelled" },
  ];

  return (
    <div className="space-y-3">
      <div className="k-card p-4 space-y-2">
        <p className="k-section-title">✦ booking status</p>
        <div className="flex gap-2">
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => updateStatus(opt.value)}
              disabled={updatingStatus || status === opt.value}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all disabled:cursor-default ${
                status === opt.value
                  ? `k-badge ${opt.activeClass}`
                  : "k-btn-ghost"
              }`}
              style={{ display: "block", width: undefined, flex: 1 }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {!result && (
          <p className="text-xs k-dim text-center">
            {hasCalendarEvent
              ? "Tapping below will update the existing event — no duplicate created."
              : "This will add a new event to your Google Calendar."}
          </p>
        )}
        <button
          onClick={syncToCalendar}
          disabled={syncing || !!result}
          className={result ? "k-btn-outline w-full rounded-xl py-3 text-sm font-medium" : "k-btn w-full rounded-xl py-3 text-sm font-medium"}
        >
          {syncing ? "Syncing..." :
           result  ? (result.action === "updated" ? "✓ Calendar event updated" : "✓ Added to Google Calendar") :
           hasCalendarEvent ? "Update Google Calendar event" : "Add to Google Calendar"}
        </button>
        {result?.htmlLink && (
          <a href={result.htmlLink} target="_blank" rel="noopener noreferrer"
            className="block text-center text-xs k-teal underline underline-offset-2">
            Open in Google Calendar →
          </a>
        )}
        {error && <p className="text-xs text-center" style={{ color: "var(--red)" }}>{error}</p>}
      </div>
    </div>
  );
}
