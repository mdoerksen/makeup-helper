"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewBookingPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true); setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res    = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Failed to save");
      router.push(`/dashboard/bookings/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSaving(false);
    }
  }

  const fields = [
    { name: "client_name",     label: "Client name",       type: "text",   required: true },
    { name: "client_email",    label: "Email",             type: "email"  },
    { name: "client_phone",    label: "Phone",             type: "tel"    },
    { name: "service_type",    label: "Service type",      type: "text",   placeholder: "e.g. Bridal makeup" },
    { name: "event_date",      label: "Date",              type: "date"   },
    { name: "event_time",      label: "Time",              type: "time"   },
    { name: "location",        label: "Location",          type: "text"   },
    { name: "price",           label: "Price ($)",         type: "number" },
    { name: "deposit_amount",  label: "Deposit amount ($)", type: "number" },
  ];

  return (
    <div className="space-y-6 fade-up">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/bookings" className="text-sm k-teal hover:opacity-70 transition-opacity">←</Link>
        <h1 className="k-page-title">ADD A CLIENT ✦</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {fields.map((f) => (
          <div key={f.name} className="space-y-1">
            <label className="k-label" htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} type={f.type} required={f.required}
              placeholder={f.placeholder} className="k-input" />
          </div>
        ))}

        <div className="space-y-1">
          <label className="k-label" htmlFor="notes">Notes</label>
          <textarea id="notes" name="notes" rows={3} className="k-input" style={{ resize: "none" }} />
        </div>

        {error && <p className="text-sm" style={{ color: "var(--red)" }}>{error}</p>}

        <button type="submit" disabled={saving} className="k-btn">
          {saving ? "Saving..." : "Save booking ✦"}
        </button>
      </form>
    </div>
  );
}
