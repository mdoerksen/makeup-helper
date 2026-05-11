"use client";

import { useState } from "react";

export function BookingActions({ bookingId }: { bookingId: string }) {
  const [syncing, setSyncing] = useState(false);
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setSynced(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        onClick={syncToCalendar}
        disabled={syncing || synced}
        className="w-full bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
      >
        {synced ? "✓ Added to Google Calendar" : syncing ? "Syncing..." : "Add to Google Calendar"}
      </button>
      {error && <p className="text-xs text-red-600 text-center">{error}</p>}
    </div>
  );
}
