"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

type ParsedBooking = {
  client_name?: string; client_email?: string; client_phone?: string;
  service_type?: string; event_date?: string; event_time?: string;
  location?: string; price?: string; deposit_amount?: string; notes?: string;
};

export default function ParsePage() {
  const router  = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode,    setMode]    = useState<"text" | "file">("text");
  const [text,    setText]    = useState("");
  const [file,    setFile]    = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parsed,  setParsed]  = useState<ParsedBooking | null>(null);
  const [edited,  setEdited]  = useState<ParsedBooking | null>(null);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  async function handleParse() {
    if (mode === "text" && !text.trim()) return;
    if (mode === "file" && !file) return;
    setParsing(true); setError(null); setParsed(null);
    try {
      const res = mode === "text"
        ? await fetch("/api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
        : await fetch("/api/parse", { method: "POST", body: (() => { const f = new FormData(); f.append("file", file!); return f; })() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Parsing failed");
      setParsed(data); setEdited(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setParsing(false);
    }
  }

  async function handleSave() {
    if (!edited) return;
    setSaving(true); setError(null);
    try {
      const res  = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edited) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      router.push(`/dashboard/bookings/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSaving(false);
    }
  }

  const editFields: { key: keyof ParsedBooking; label: string; type?: string }[] = [
    { key: "client_name",    label: "Client name"  },
    { key: "client_email",   label: "Email",        type: "email"  },
    { key: "client_phone",   label: "Phone",        type: "tel"    },
    { key: "service_type",   label: "Service"       },
    { key: "event_date",     label: "Date",         type: "date"   },
    { key: "event_time",     label: "Time",         type: "time"   },
    { key: "location",       label: "Location"      },
    { key: "price",          label: "Price ($)",    type: "number" },
    { key: "deposit_amount", label: "Deposit ($)",  type: "number" },
    { key: "notes",          label: "Notes"         },
  ];

  return (
    <div className="space-y-6 fade-up">
      <div>
        <h1 className="k-page-title">SPILL THE TEA ✦</h1>
        <p className="font-vt323 text-lg k-muted mt-0.5">paste a message or drop a contract — we&apos;ll handle the rest</p>
      </div>

      <div className="flex gap-2">
        {(["text", "file"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
              mode === m ? "k-tab-active" : "k-tab-inactive"
            }`}>
            {m === "text" ? "Paste text" : "Upload contract"}
          </button>
        ))}
      </div>

      {mode === "text" ? (
        <textarea value={text} onChange={(e) => setText(e.target.value)}
          placeholder={"Paste any message here...\n\nFor example:\n\"Hey! I'd love to book you for my wedding on June 14th. Bridal makeup for 2. Sarah Miller, sarah@email.com. Budget ~$400.\""}
          rows={7} className="k-input" style={{ resize: "none" }} />
      ) : (
        <div onClick={() => fileRef.current?.click()}
          className="k-card p-8 text-center cursor-pointer hover:opacity-80 transition-opacity"
          style={{ border: "2px dashed rgba(57,197,187,0.3)" }}>
          <input ref={fileRef} type="file" accept=".pdf,image/*" className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {file ? (
            <div className="space-y-1">
              <p className="k-section-title">{file.type === "application/pdf" ? "PDF" : "Image"}</p>
              <p className="text-sm font-medium k-text">{file.name}</p>
              <p className="text-xs k-dim">Tap to change</p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full k-card flex items-center justify-center mx-auto mb-2">
                <span className="k-teal">↑</span>
              </div>
              <p className="text-sm font-medium k-text">Tap to upload</p>
              <p className="text-xs k-dim">PDF or image (PNG, JPG)</p>
            </div>
          )}
        </div>
      )}

      {error && <p className="k-alert-error">{error}</p>}

      {!parsed && (
        <button onClick={handleParse} disabled={parsing || (mode === "text" ? !text.trim() : !file)}
          className="k-btn">
          {parsing ? "AI is reading your tea leaves..." : "Extract booking details ✦"}
        </button>
      )}

      {edited && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium k-text">Review & edit</p>
            <span className="k-badge k-badge-connected">AI extracted</span>
          </div>
          <div className="space-y-2">
            {editFields.map(({ key, label, type }) => (
              <div key={key} className="space-y-1">
                <label className="k-label">{label}</label>
                <input type={type ?? "text"} value={(edited[key] as string) ?? ""}
                  onChange={(e) => setEdited({ ...edited, [key]: e.target.value })}
                  className="k-input" />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setParsed(null); setEdited(null); }} className="k-btn-ghost flex-1 rounded-xl py-3 text-sm">
              Start over
            </button>
            <button onClick={handleSave} disabled={saving} className="k-btn flex-1 rounded-xl py-3 text-sm">
              {saving ? "Saving..." : "Save booking ✦"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
