"use client";

import { useState } from "react";

export function BookingActions({
  bookingId,
  hasCalendarEvent,
}: {
  bookingId: string;
  hasCalendarEvent: boolean;
}) {
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<{ action: "created" | "updated"; htmlLink?: string } | null>(null);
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
      setResult({ action: data.action, htmlLink: data.htmlLink });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSyncing(false);
    }
  }

  const buttonLabel = () => {
    if (syncing) return "Syncing...";
    if (result) return result.action === "updated" ? "✓ Calendar event updated" : "✓ Added to Google Calendar";
    return hasCalendarEvent ? "Update Google Calendar event" : "Add to Google Calendar";
  };

  return (
    <div className="space-y-3">
      {/* Explain what will happen before the user taps */}
      {!result && (
        <p className="text-xs text-stone-400 text-center">
          {hasCalendarEvent
            ? "This booking already has a calendar event. Tapping below will update it with the latest details — it will not create a duplicate."
            : "This will create a new event in your Google Calendar. If you already have this client manually added, you'll want to delete that old event after."}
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
  );
}
