"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

type ParsedBooking = {
  client_name?: string;
  client_email?: string;
  client_phone?: string;
  service_type?: string;
  event_date?: string;
  event_time?: string;
  location?: string;
  price?: string;
  deposit_amount?: string;
  notes?: string;
};

export default function ParsePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedBooking | null>(null);
  const [edited, setEdited] = useState<ParsedBooking | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleParse() {
    if (mode === "text" && !text.trim()) return;
    if (mode === "file" && !file) return;

    setParsing(true);
    setError(null);
    setParsed(null);

    try {
      let res: Response;
      if (mode === "text") {
        res = await fetch("/api/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
      } else {
        const form = new FormData();
        form.append("file", file!);
        res = await fetch("/api/parse", { method: "POST", body: form });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Parsing failed");
      setParsed(data);
      setEdited(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setParsing(false);
    }
  }

  async function handleSave() {
    if (!edited) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edited),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save");
      router.push(`/dashboard/bookings/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSaving(false);
    }
  }

  const editFields: { key: keyof ParsedBooking; label: string; type?: string }[] = [
    { key: "client_name", label: "Client name" },
    { key: "client_email", label: "Email", type: "email" },
    { key: "client_phone", label: "Phone", type: "tel" },
    { key: "service_type", label: "Service" },
    { key: "event_date", label: "Date", type: "date" },
    { key: "event_time", label: "Time", type: "time" },
    { key: "location", label: "Location" },
    { key: "price", label: "Price ($)", type: "number" },
    { key: "deposit_amount", label: "Deposit ($)", type: "number" },
    { key: "notes", label: "Notes" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Parse a message</h1>
        <p className="text-stone-500 text-sm mt-0.5">
          Paste a text from Instagram, SMS, or email — or upload a contract.
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode("text")}
          className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
            mode === "text"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
          }`}
        >
          Paste text
        </button>
        <button
          onClick={() => setMode("file")}
          className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
            mode === "file"
              ? "bg-stone-900 text-white"
              : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
          }`}
        >
          Upload contract
        </button>
      </div>

      {mode === "text" ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Paste any message here...\n\nFor example:\n\"Hey! I'd love to book you for my wedding on June 14th. It's a bridal makeup for 2. My name is Sarah Miller, sarah@email.com. Budget is around $400.\""}
          rows={7}
          className="w-full bg-white border border-stone-200 rounded-xl px-4 py-3 text-sm text-stone-900 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900/10 resize-none"
        />
      ) : (
        <div
          onClick={() => fileRef.current?.click()}
          className="w-full border-2 border-dashed border-stone-200 rounded-xl p-8 text-center cursor-pointer hover:border-stone-300 transition-colors"
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,image/*"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {file ? (
            <div className="space-y-1">
              <p className="text-xs font-medium text-stone-500 uppercase tracking-widest">
                {file.type === "application/pdf" ? "PDF" : "Image"}
              </p>
              <p className="text-sm font-medium text-stone-800">{file.name}</p>
              <p className="text-xs text-stone-400">Tap to change</p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="w-8 h-8 rounded-full border border-stone-200 flex items-center justify-center mx-auto mb-2">
                <span className="text-stone-400 text-sm">↑</span>
              </div>
              <p className="text-sm font-medium text-stone-700">Tap to upload</p>
              <p className="text-xs text-stone-400">PDF or image (PNG, JPG)</p>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!parsed && (
        <button
          onClick={handleParse}
          disabled={parsing || (mode === "text" ? !text.trim() : !file)}
          className="w-full bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 disabled:opacity-40 transition-colors"
        >
          {parsing ? "Parsing with AI..." : "Extract booking details"}
        </button>
      )}

      {/* Parsed result — editable */}
      {edited && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-stone-900">Review & edit</p>
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">AI extracted</span>
          </div>

          <div className="space-y-2">
            {editFields.map(({ key, label, type }) => (
              <div key={key} className="space-y-1">
                <label className="text-xs text-stone-400 font-medium">{label}</label>
                <input
                  type={type ?? "text"}
                  value={(edited[key] as string) ?? ""}
                  onChange={(e) => setEdited({ ...edited, [key]: e.target.value })}
                  className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900/10"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => { setParsed(null); setEdited(null); }}
              className="flex-1 border border-stone-200 text-stone-700 rounded-xl py-3 text-sm font-medium hover:bg-stone-50 transition-colors"
            >
              Start over
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save booking"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
