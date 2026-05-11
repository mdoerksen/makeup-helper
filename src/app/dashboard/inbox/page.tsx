"use client";

import { useState, useEffect, useMemo } from "react";
import { Pagination } from "@/components/Pagination";

const PER_PAGE = 20;

type Thread = {
  id: string;
  gmail_thread_id: string;
  subject: string | null;
  from_name: string | null;
  from_email: string | null;
  snippet: string | null;
  received_at: string | null;
  needs_reply: boolean;
  has_contract: boolean;
  booking_id: string | null;
  processed: boolean;
  source: "gmail" | "wix";
  wix_conversation_id: string | null;
};

export default function InboxPage() {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanningWix, setScanningWix] = useState(false);
  const [wixResult, setWixResult] = useState<{ saved: number } | null>(null);
  const [extractingAll, setExtractingAll] = useState(false);
  const [extractResult, setExtractResult] = useState<{ created: number } | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [filter, setFilter] = useState<"all" | "needs_reply">("needs_reply");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/gmail/status")
      .then((r) => r.json())
      .then((d) => setConnected(d.connected))
      .catch(() => setConnected(false));

    fetchThreads();
  }, []);

  async function fetchThreads() {
    const res = await fetch("/api/inbox");
    if (res.ok) {
      const data = await res.json();
      setThreads(data.threads ?? []);
    }
  }

  async function connectGmail() {
    const res = await fetch("/api/auth/google");
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  async function scanInbox() {
    setScanning(true);
    setError(null);
    try {
      const res = await fetch("/api/gmail/scan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed");
      await fetchThreads();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setScanning(false);
    }
  }

  async function scanWix() {
    setScanningWix(true);
    setWixResult(null);
    setError(null);
    try {
      const res = await fetch("/api/wix/scan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Wix scan failed");
      setWixResult({ saved: data.saved });
      await fetchThreads();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setScanningWix(false);
    }
  }

  async function extractAll() {
    setExtractingAll(true);
    setExtractResult(null);
    setError(null);
    try {
      const res = await fetch("/api/gmail/extract-all", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setExtractResult({ created: data.created });
      await fetchThreads();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setExtractingAll(false);
    }
  }

  const filtered = useMemo(
    () => (filter === "needs_reply" ? threads.filter((t) => t.needs_reply) : threads),
    [threads, filter]
  );
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const pageSlice = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function timeAgo(dateStr: string | null) {
    if (!dateStr) return "";
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return `${Math.floor(days / 30)}mo ago`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Inbox</h1>
        <p className="text-stone-500 text-sm mt-0.5">
          Find unanswered emails and extract bookings.
        </p>
      </div>

      {/* Gmail connection */}
      <div className="bg-white border border-stone-100 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">📧</span>
            <span className="text-sm font-medium text-stone-800">Gmail</span>
          </div>
          {connected === null ? (
            <span className="text-xs text-stone-400">Checking...</span>
          ) : connected ? (
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
              Connected
            </span>
          ) : (
            <button
              onClick={connectGmail}
              className="text-xs bg-stone-900 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-stone-800 transition-colors"
            >
              Connect Gmail
            </button>
          )}
        </div>

        {connected && (
          <div className="space-y-2">
            <button
              onClick={scanInbox}
              disabled={scanning || extractingAll}
              className="w-full border border-stone-200 text-stone-700 rounded-xl py-2.5 text-sm font-medium hover:bg-stone-50 disabled:opacity-50 transition-colors"
            >
              {scanning ? "Scanning your inbox..." : "Scan inbox for booking emails"}
            </button>

            {threads.length > 0 && (
              <button
                onClick={extractAll}
                disabled={extractingAll || scanning}
                className="w-full bg-stone-900 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
              >
                {extractingAll
                  ? "Extracting all bookings... (this may take a minute)"
                  : "Extract all bookings at once"}
              </button>
            )}

            {extractResult && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                <p className="text-sm font-medium text-emerald-800">
                  ✓ {extractResult.created} booking{extractResult.created !== 1 ? "s" : ""} created
                </p>
                <p className="text-xs text-emerald-600 mt-0.5">
                  Emails with contracts → confirmed · Inquiries only → pending
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wix inbox */}
      <div className="bg-white border border-stone-100 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-stone-800">Wix Inbox</span>
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Connected</span>
          </div>
        </div>
        <button
          onClick={scanWix}
          disabled={scanningWix}
          className="w-full border border-stone-200 text-stone-700 rounded-xl py-2.5 text-sm font-medium hover:bg-stone-50 disabled:opacity-50 transition-colors"
        >
          {scanningWix ? "Scanning Wix contacts..." : "Scan Wix inquiry messages"}
        </button>
        {wixResult && (
          <p className="text-xs text-center text-emerald-700">
            ✓ {wixResult.saved} new Wix {wixResult.saved === 1 ? "inquiry" : "inquiries"} imported
          </p>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{error}</p>
      )}

      {threads.length > 0 && (
        <>
          {/* Filter tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => { setFilter("needs_reply"); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === "needs_reply"
                  ? "bg-stone-900 text-white"
                  : "bg-white border border-stone-200 text-stone-600"
              }`}
            >
              Needs reply ({threads.filter((t) => t.needs_reply).length})
            </button>
            <button
              onClick={() => { setFilter("all"); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === "all"
                  ? "bg-stone-900 text-white"
                  : "bg-white border border-stone-200 text-stone-600"
              }`}
            >
              All ({threads.length})
            </button>
          </div>

          {/* Thread list */}
          <div className="space-y-2">
            {pageSlice.map((thread) => (
              <ThreadCard key={thread.id} thread={thread} timeAgo={timeAgo} onUpdate={fetchThreads} />
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-10 text-stone-400">
                <p className="text-sm">All caught up.</p>
              </div>
            )}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {threads.length === 0 && connected && !scanning && (
        <div className="text-center py-10 text-stone-400">
          <p className="text-sm font-medium text-stone-600">No emails scanned yet</p>
          <p className="text-xs mt-1">Tap &quot;Scan inbox&quot; above to get started.</p>
        </div>
      )}
    </div>
  );
}

function ThreadCard({
  thread,
  timeAgo,
  onUpdate,
}: {
  thread: Thread;
  timeAgo: (d: string | null) => string;
  onUpdate: () => void;
})
 {
  const [expanded, setExpanded] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function extractBooking() {
    setExtracting(true);
    try {
      const res = await fetch("/api/gmail/extract-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: thread.id }),
      });
      if (res.ok) {
        setExtracted(true);
        onUpdate();
      }
    } finally {
      setExtracting(false);
    }
  }

  async function markReplied() {
    await fetch(`/api/inbox/${thread.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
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
    <div
      className={`bg-white border rounded-xl overflow-hidden transition-colors ${
        thread.needs_reply ? "border-amber-200" : "border-stone-100"
      }`}
    >
      <button
        className="w-full text-left p-4 space-y-1"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {thread.needs_reply && (
                <span className="w-2 h-2 bg-amber-400 rounded-full shrink-0" />
              )}
              <p className="text-sm font-medium text-stone-900 truncate">
                {thread.from_name ?? thread.from_email ?? "Unknown"}
              </p>
            </div>
            <p className="text-xs text-stone-600 truncate mt-0.5">
              {thread.subject ?? "(no subject)"}
            </p>
            {!expanded && (
              <p className="text-xs text-stone-400 truncate mt-0.5">{thread.snippet}</p>
            )}
          </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="text-xs text-stone-400">{timeAgo(thread.received_at)}</p>
                    {thread.source === "wix" && (
                      <span className="block text-xs text-violet-500 font-medium">wix</span>
                    )}
                    {thread.has_contract && (
                      <span className="block text-xs text-blue-500 font-medium">contract</span>
                    )}
                    {thread.booking_id && (
                      <span className="block text-xs text-emerald-600">✓ Extracted</span>
                    )}
                  </div>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-stone-50 pt-3">
          {thread.snippet && (
            <p className="text-xs text-stone-600 leading-relaxed">{thread.snippet}</p>
          )}
          <div className="flex gap-2 flex-wrap">
            {!thread.booking_id && !extracted && (
              <button
                onClick={extractBooking}
                disabled={extracting}
                className="flex-1 bg-stone-900 text-white rounded-lg py-2 text-xs font-medium hover:bg-stone-800 disabled:opacity-50 transition-colors"
              >
                {extracting ? "Extracting..." : "Extract booking with AI"}
              </button>
            )}
            {(thread.booking_id || extracted) && (
              <span className="text-xs text-emerald-600 font-medium self-center">✓ Booking extracted</span>
            )}
            {thread.source !== "wix" && (
              <a
                href={`https://mail.google.com/mail/u/0/#thread/${thread.gmail_thread_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 border border-stone-200 text-stone-600 rounded-lg text-xs font-medium hover:bg-stone-50 transition-colors"
              >
                Open in Gmail
              </a>
            )}
            {thread.source === "wix" && (
              <a
                href="https://manage.wix.com/inbox"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 border border-stone-200 text-stone-600 rounded-lg text-xs font-medium hover:bg-stone-50 transition-colors"
              >
                Open in Wix
              </a>
            )}
          </div>

          {/* Replied/remove actions */}
          <div className="flex gap-2 pt-1 border-t border-stone-50">
            {thread.needs_reply && (
              <button
                onClick={markReplied}
                className="flex-1 text-xs text-stone-500 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 transition-colors"
              >
                ✓ Mark as replied
              </button>
            )}
            <button
              onClick={deleteThread}
              disabled={deleting}
              className="flex-1 text-xs text-red-500 py-1.5 rounded-lg border border-red-100 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              {deleting ? "Removing..." : "Remove from list"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
