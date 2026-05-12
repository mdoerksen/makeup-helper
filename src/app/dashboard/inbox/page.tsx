"use client";

import { useState, useEffect, useMemo } from "react";
import { Pagination } from "@/components/Pagination";

const PER_PAGE = 20;

type Thread = {
  id: string; gmail_thread_id: string; subject: string | null;
  from_name: string | null; from_email: string | null; snippet: string | null;
  received_at: string | null; needs_reply: boolean; has_contract: boolean;
  booking_id: string | null; processed: boolean; source: "gmail" | "wix";
  wix_conversation_id: string | null;
};

export default function InboxPage() {
  const [connected,     setConnected]     = useState<boolean | null>(null);
  const [scanning,      setScanning]      = useState(false);
  const [scanningWix,   setScanningWix]   = useState(false);
  const [wixResult,     setWixResult]     = useState<{ saved: number } | null>(null);
  const [extractingAll, setExtractingAll] = useState(false);
  const [extractResult, setExtractResult] = useState<{ created: number } | null>(null);
  const [threads,       setThreads]       = useState<Thread[]>([]);
  const [filter,        setFilter]        = useState<"all" | "needs_reply">("needs_reply");
  const [page,          setPage]          = useState(1);
  const [error,         setError]         = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gmail/status").then((r) => r.json()).then((d) => setConnected(d.connected)).catch(() => setConnected(false));
    fetchThreads();
  }, []);

  async function fetchThreads() {
    const res = await fetch("/api/inbox");
    if (res.ok) setThreads((await res.json()).threads ?? []);
  }

  async function connectGmail() {
    const data = await fetch("/api/auth/google").then((r) => r.json());
    if (data.url) window.location.href = data.url;
  }

  async function scanInbox() {
    setScanning(true); setError(null);
    try {
      const res = await fetch("/api/gmail/scan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed");
      await fetchThreads();
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setScanning(false); }
  }

  async function scanWix() {
    setScanningWix(true); setWixResult(null); setError(null);
    try {
      const res = await fetch("/api/wix/scan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Wix scan failed");
      setWixResult({ saved: data.saved });
      await fetchThreads();
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setScanningWix(false); }
  }

  async function extractAll() {
    setExtractingAll(true); setExtractResult(null); setError(null);
    try {
      const res = await fetch("/api/gmail/extract-all", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setExtractResult({ created: data.created });
      await fetchThreads();
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setExtractingAll(false); }
  }

  const filtered   = useMemo(() => filter === "needs_reply" ? threads.filter((t) => t.needs_reply) : threads, [threads, filter]);
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageSlice  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function timeAgo(d: string | null) {
    if (!d) return "";
    const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7)  return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return `${Math.floor(days / 30)}mo ago`;
  }

  return (
    <div className="space-y-5 fade-up">
      <div>
        <h1 className="k-page-title">THE MESSAGES ✦</h1>
        <p className="font-vt323 text-lg k-muted mt-0.5">who needs a reply? who&apos;s ghosting? let&apos;s see.</p>
      </div>

      {/* Gmail */}
      <div className="k-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-vt323 text-lg k-text">Gmail</span>
          {connected === null ? (
            <span className="text-xs k-dim">Checking...</span>
          ) : connected ? (
            <span className="k-badge k-badge-connected">Connected</span>
          ) : (
            <button onClick={connectGmail} className="k-btn k-btn-xs">Connect Gmail</button>
          )}
        </div>
        {connected && (
          <div className="space-y-2">
            <button onClick={scanInbox} disabled={scanning || extractingAll} className="k-btn-outline">
              {scanning ? "Scanning your inbox..." : "Scan inbox for booking emails"}
            </button>
            {threads.length > 0 && (
              <button onClick={extractAll} disabled={extractingAll || scanning} className="k-btn">
                {extractingAll ? "Extracting all bookings... (this may take a minute)" : "Extract all bookings at once ✦"}
              </button>
            )}
            {extractResult && (
              <div className="k-alert-success text-center">
                <p className="text-sm font-medium" style={{ color: "var(--green)" }}>
                  ✓ {extractResult.created} booking{extractResult.created !== 1 ? "s" : ""} created
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--green)", opacity: 0.8 }}>
                  Emails with contracts → confirmed · Inquiries only → pending
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wix */}
      <div className="k-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-vt323 text-lg k-text">Wix Inbox</span>
          <span className="k-badge k-badge-connected">Connected</span>
        </div>
        <button onClick={scanWix} disabled={scanningWix} className="k-btn-outline" style={{ borderColor: "rgba(167,139,250,0.4)", color: "#7c3aed" }}>
          {scanningWix ? "Scanning Wix contacts..." : "Scan Wix inquiry messages"}
        </button>
        {wixResult && (
          <p className="text-xs text-center" style={{ color: "var(--green)" }}>
            ✓ {wixResult.saved} new Wix {wixResult.saved === 1 ? "inquiry" : "inquiries"} imported
          </p>
        )}
      </div>

      {error && <div className="k-alert-error">{error}</div>}

      {threads.length > 0 && (
        <>
          <div className="flex gap-2">
            {[
              { key: "needs_reply" as const, label: `ghosting alert (${threads.filter((t) => t.needs_reply).length})` },
              { key: "all"         as const, label: `all (${threads.length})` },
            ].map((t) => (
              <button key={t.key} onClick={() => { setFilter(t.key); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filter === t.key ? "k-tab-active" : "k-tab-inactive"
                }`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {pageSlice.map((thread) => (
              <ThreadCard key={thread.id} thread={thread} timeAgo={timeAgo} onUpdate={fetchThreads} />
            ))}
            {filtered.length === 0 && (
              <div className="k-card text-center py-10">
                <p className="font-vt323 text-xl k-teal">no ghosts here ✦</p>
              </div>
            )}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {threads.length === 0 && connected && !scanning && (
        <div className="k-card text-center py-10">
          <p className="font-vt323 text-xl k-teal">nothing scanned yet ✦</p>
          <p className="text-xs k-dim mt-1">Tap &quot;Scan inbox&quot; above to get started.</p>
        </div>
      )}
    </div>
  );
}

function ThreadCard({ thread, timeAgo, onUpdate }: {
  thread: Thread; timeAgo: (d: string | null) => string; onUpdate: () => void;
}) {
  const [expanded,   setExpanded]   = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extracted,  setExtracted]  = useState(false);
  const [deleting,   setDeleting]   = useState(false);

  async function extractBooking() {
    setExtracting(true);
    try {
      const res = await fetch("/api/gmail/extract-booking", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: thread.id }),
      });
      if (res.ok) { setExtracted(true); onUpdate(); }
    } finally { setExtracting(false); }
  }

  async function markReplied() {
    await fetch(`/api/inbox/${thread.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ needs_reply: false }),
    });
    onUpdate();
  }

  async function deleteThread() {
    setDeleting(true);
    await fetch(`/api/inbox/${thread.id}`, { method: "DELETE" });
    onUpdate();
  }

  return (
    <div className="k-card overflow-hidden" style={{ borderColor: thread.needs_reply ? "rgba(255,185,222)" : undefined }}>
      <button className="w-full text-left p-4 space-y-1" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {thread.needs_reply && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: "var(--amber)" }} />}
              <p className="text-sm font-medium k-text truncate">
                {thread.from_name ?? thread.from_email ?? "Unknown"}
              </p>
            </div>
            <p className="text-xs k-muted truncate mt-0.5">{thread.subject ?? "(no subject)"}</p>
            {!expanded && <p className="text-xs k-dim truncate mt-0.5">{thread.snippet}</p>}
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            <p className="text-xs k-dim">{timeAgo(thread.received_at)}</p>
            {thread.source === "wix"   && <span className="block k-badge k-badge-wix">wix</span>}
            {thread.has_contract       && <span className="block k-badge k-badge-blue">contract</span>}
            {thread.booking_id         && <span className="block text-xs" style={{ color: "var(--green)" }}>✓ Extracted</span>}
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-3 space-y-3" style={{ borderTop: "1px solid rgba(57,197,187,0.1)" }}>
          {thread.snippet && <p className="text-xs k-muted leading-relaxed">{thread.snippet}</p>}
          <div className="flex gap-2 flex-wrap">
            {!thread.booking_id && !extracted && (
              <button onClick={extractBooking} disabled={extracting} className="k-btn flex-1 py-2 text-xs" style={{ width: "auto" }}>
                {extracting ? "Extracting..." : "Extract booking with AI ✦"}
              </button>
            )}
            {(thread.booking_id || extracted) && (
              <span className="text-xs font-medium self-center" style={{ color: "var(--green)" }}>✓ Booking extracted</span>
            )}
            {thread.source !== "wix" && (
              <a href={`https://mail.google.com/mail/u/0/#thread/${thread.gmail_thread_id}`}
                target="_blank" rel="noopener noreferrer"
                className="k-btn-outline px-3 py-2 text-xs font-medium" style={{ width: "auto", display: "inline-block" }}>
                Open in Gmail
              </a>
            )}
            {thread.source === "wix" && (
              <a href="https://manage.wix.com/inbox" target="_blank" rel="noopener noreferrer"
                className="k-btn-outline px-3 py-2 text-xs font-medium" style={{ width: "auto", display: "inline-block", borderColor: "rgba(167,139,250,0.4)", color: "#7c3aed" }}>
                Open in Wix
              </a>
            )}
          </div>
          <div className="flex gap-2 pt-1" style={{ borderTop: "1px solid rgba(57,197,187,0.08)" }}>
            {thread.needs_reply && (
              <button onClick={markReplied} className="flex-1 text-xs py-1.5 rounded-lg k-btn-outline" style={{ width: "auto", padding: "0.375rem 0.75rem" }}>
                ✓ Mark as replied
              </button>
            )}
            <button onClick={deleteThread} disabled={deleting}
              className="flex-1 text-xs py-1.5 rounded-lg transition-all hover:opacity-70 disabled:opacity-40"
              style={{ background: "#fee2e2", border: "1px solid #fecaca", color: "var(--red)" }}>
              {deleting ? "Removing..." : "Remove from list"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
