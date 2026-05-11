"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BookingActions({
  bookingId,
  hasCalendarEvent,
  currentStatus,
}: {
  bookingId: string;
  hasCalendarEvent: boolean;
  currentStatus: string;
}) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<{ action: "created" | "updated"; htmlLink?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(currentStatus);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  async function syncToCalendar() {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/calendar/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to sync");
      setResult({ action: data.action, htmlLink: data.htmlLink });

      // Auto-confirm if it was pending
      if (status === "pending") {
        await updateStatus("confirmed");
      }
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
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      setStatus(newStatus);
      router.refresh();
    } finally {
      setUpdatingStatus(false);
    }
  }

  const buttonLabel = () => {
    if (syncing) return "Syncing...";
    if (result) return result.action === "updated" ? "✓ Calendar event updated" : "✓ Added to Google Calendar";
    return hasCalendarEvent ? "Update Google Calendar event" : "Add to Google Calendar";
  };

  const statusOptions: { value: string; label: string; color: string }[] = [
    { value: "confirmed", label: "Confirmed", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { value: "pending", label: "Pending", color: "bg-amber-50 text-amber-700 border-amber-200" },
    { value: "cancelled", label: "Cancelled", color: "bg-red-50 text-red-700 border-red-200" },
  ];

  const currentOption = statusOptions.find((o) => o.value === status) ?? statusOptions[0];

  return (
    <div className="space-y-3">

      {/* Status toggle */}
      <div className="bg-white border border-stone-100 rounded-xl p-4 space-y-2">
        <p className="text-xs text-stone-400 uppercase tracking-widest font-medium">Booking status</p>
        <div className="flex gap-2">
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => updateStatus(opt.value)}
              disabled={updatingStatus || status === opt.value}
              className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-colors ${
                status === opt.value
                  ? opt.color
                  : "bg-white border-stone-200 text-stone-400 hover:bg-stone-50"
              } disabled:cursor-default`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar sync */}
      <div className="space-y-2">
        {!result && (
          <p className="text-xs text-stone-400 text-center">
            {hasCalendarEvent
              ? "Tapping below will update the existing calendar event — no duplicate will be created."
              : "This will create a new event in your Google Calendar. If you already have this client manually added, delete that old event after."}
          </p>
        )}

        <button
          onClick={syncToCalendar}
          disabled={syncing || !!result}
          className="w-full bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
        >
          {buttonLabel()}
        </button>

        {result?.htmlLink && (
          <a
            href={result.htmlLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-xs text-stone-500 underline underline-offset-2"
          >
            Open in Google Calendar →
          </a>
        )}

        {error && <p className="text-xs text-red-600 text-center">{error}</p>}
      </div>
    </div>
  );
}
