import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { IconInbox, IconSparkle, IconCalendar } from "@/components/Icons";

export default async function DashboardPage() {
  const { userId } = await auth();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "confirmed")
    .order("event_date", { ascending: true });

  const { data: threads } = await supabase
    .from("email_threads")
    .select("*")
    .eq("user_id", userId)
    .eq("needs_reply", true)
    .eq("processed", true);

  const upcomingBookings = (bookings ?? []).filter((b) => {
    if (!b.event_date) return false;
    return new Date(b.event_date) >= new Date();
  });

  const nextBooking = upcomingBookings[0];
  const unrepliedCount = (threads ?? []).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Good morning</h1>
        <p className="text-stone-400 text-sm mt-0.5">Here&apos;s what needs your attention.</p>
      </div>

      {unrepliedCount > 0 && (
        <Link href="/dashboard/inbox">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-amber-900">
                {unrepliedCount} email{unrepliedCount !== 1 ? "s" : ""} need a reply
              </p>
              <p className="text-xs text-amber-700 mt-0.5">Tap to review your inbox</p>
            </div>
            <span className="text-amber-400 text-sm">→</span>
          </div>
        </Link>
      )}

      {nextBooking ? (
        <div className="bg-white border border-stone-100 rounded-xl p-4 space-y-1">
          <p className="text-xs text-stone-400 uppercase tracking-widest font-medium">Next booking</p>
          <p className="text-base font-semibold text-stone-900">{nextBooking.client_name ?? "Client"}</p>
          <p className="text-sm text-stone-500">{nextBooking.service_type ?? "Makeup"}</p>
          <p className="text-sm text-stone-400">
            {nextBooking.event_date
              ? new Date(nextBooking.event_date + "T00:00:00").toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
              : "Date TBD"}
            {nextBooking.event_time ? ` · ${nextBooking.event_time.slice(0, 5)}` : ""}
          </p>
          {nextBooking.location && (
            <p className="text-xs text-stone-400">{nextBooking.location}</p>
          )}
        </div>
      ) : (
        <div className="bg-white border border-stone-100 rounded-xl p-4 text-center text-sm text-stone-400 py-8">
          No upcoming bookings. Scan your inbox to import them.
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-stone-100 rounded-xl p-3 text-center">
          <p className="text-2xl font-semibold text-stone-900">{upcomingBookings.length}</p>
          <p className="text-xs text-stone-400 mt-0.5">Upcoming</p>
        </div>
        <div className="bg-white border border-stone-100 rounded-xl p-3 text-center">
          <p className="text-2xl font-semibold text-stone-900">{bookings?.length ?? 0}</p>
          <p className="text-xs text-stone-400 mt-0.5">Total 2026</p>
        </div>
        <div className="bg-white border border-stone-100 rounded-xl p-3 text-center">
          <p className="text-2xl font-semibold text-amber-500">{unrepliedCount}</p>
          <p className="text-xs text-stone-400 mt-0.5">Need reply</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-stone-400 uppercase tracking-widest font-medium">Quick actions</p>
        <Link
          href="/dashboard/inbox"
          className="flex items-center gap-3 bg-white border border-stone-100 rounded-xl p-4 hover:bg-stone-50 transition-colors"
        >
          <IconInbox className="w-5 h-5 text-stone-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-stone-900">Scan Gmail inbox</p>
            <p className="text-xs text-stone-400">Find unanswered emails &amp; extract bookings</p>
          </div>
          <span className="ml-auto text-stone-300 text-sm">→</span>
        </Link>
        <Link
          href="/dashboard/parse"
          className="flex items-center gap-3 bg-white border border-stone-100 rounded-xl p-4 hover:bg-stone-50 transition-colors"
        >
          <IconSparkle className="w-5 h-5 text-stone-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-stone-900">Parse a message or contract</p>
            <p className="text-xs text-stone-400">Paste any text or upload a PDF / image</p>
          </div>
          <span className="ml-auto text-stone-300 text-sm">→</span>
        </Link>
        <Link
          href="/dashboard/bookings"
          className="flex items-center gap-3 bg-white border border-stone-100 rounded-xl p-4 hover:bg-stone-50 transition-colors"
        >
          <IconCalendar className="w-5 h-5 text-stone-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-stone-900">View all bookings</p>
            <p className="text-xs text-stone-400">Your complete 2026 schedule</p>
          </div>
          <span className="ml-auto text-stone-300 text-sm">→</span>
        </Link>
      </div>
    </div>
  );
}
