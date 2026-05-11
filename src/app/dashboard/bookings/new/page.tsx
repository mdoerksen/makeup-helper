"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewBookingPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form.entries());

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Failed to save");
      router.push(`/dashboard/bookings/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSaving(false);
    }
  }

  const fields = [
    { name: "client_name", label: "Client name", type: "text", required: true },
    { name: "client_email", label: "Email", type: "email" },
    { name: "client_phone", label: "Phone", type: "tel" },
    { name: "service_type", label: "Service type", type: "text", placeholder: "e.g. Bridal makeup" },
    { name: "event_date", label: "Date", type: "date" },
    { name: "event_time", label: "Time", type: "time" },
    { name: "location", label: "Location", type: "text" },
    { name: "price", label: "Price ($)", type: "number" },
    { name: "deposit_amount", label: "Deposit amount ($)", type: "number" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/bookings" className="text-stone-400 hover:text-stone-700">←</Link>
        <h1 className="text-xl font-semibold text-stone-900">Add booking</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {fields.map((f) => (
          <div key={f.name} className="space-y-1">
            <label className="text-xs text-stone-500 font-medium" htmlFor={f.name}>
              {f.label}
            </label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              required={f.required}
              placeholder={f.placeholder}
              className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
            />
          </div>
        ))}

        <div className="space-y-1">
          <label className="text-xs text-stone-500 font-medium" htmlFor="notes">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900/10 resize-none"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving..." : "Save booking"}
        </button>
      </form>
    </div>
  );
}
