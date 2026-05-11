import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Booking } from "@/lib/supabase";

function formatDate(dateStr: string | null) {
  if (!dateStr) return "TBD";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function statusColor(status: Booking["status"]) {
  if (status === "confirmed") return "bg-emerald-50 text-emerald-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
}

export default async function BookingsPage() {
  const { userId } = await auth();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*")
    .eq("user_id", userId)
    .order("event_date", { ascending: true });

  const upcoming = (bookings ?? []).filter(
    (b) => b.event_date && new Date(b.event_date) >= new Date()
  );
  const past = (bookings ?? []).filter(
    (b) => !b.event_date || new Date(b.event_date) < new Date()
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Bookings</h1>
          <p className="text-stone-500 text-sm">{bookings?.length ?? 0} total</p>
        </div>
        <Link
          href="/dashboard/bookings/new"
          className="bg-stone-900 text-white text-sm px-4 py-2 rounded-lg hover:bg-stone-800 transition-colors"
        >
          + Add
        </Link>
      </div>

      {upcoming.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs text-stone-400 uppercase tracking-wide font-medium">Upcoming</p>
          {upcoming.map((b) => (
            <Link key={b.id} href={`/dashboard/bookings/${b.id}`}>
              <div className="bg-white border border-stone-100 rounded-xl p-4 flex items-center gap-3 hover:bg-stone-50 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-stone-50 border border-stone-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-stone-700 leading-none">
                    {b.event_date ? new Date(b.event_date + "T00:00:00").toLocaleDateString("en-US", { month: "short" }) : "—"}
                  </span>
                  <span className="text-sm font-bold text-stone-900 leading-none">
                    {b.event_date ? new Date(b.event_date + "T00:00:00").getDate() : ""}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-900 truncate">{b.client_name ?? "Unknown client"}</p>
                  <p className="text-xs text-stone-500 truncate">{b.service_type ?? "Service TBD"}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(b.status)}`}>
                    {b.status}
                  </span>
                  {b.price && (
                    <span className="text-xs text-stone-400">${b.price}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}

      {past.length > 0 && (
        <section className="space-y-2">
          <p className="text-xs text-stone-400 uppercase tracking-wide font-medium">Past</p>
          {past.map((b) => (
            <Link key={b.id} href={`/dashboard/bookings/${b.id}`}>
              <div className="bg-white border border-stone-100 rounded-xl p-4 flex items-center gap-3 hover:bg-stone-50 transition-colors opacity-60">
                <div className="w-10 h-10 rounded-lg bg-stone-50 border border-stone-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-stone-500 leading-none">
                    {b.event_date ? formatDate(b.event_date).split(" ")[0] : "—"}
                  </span>
                  <span className="text-sm font-bold text-stone-700 leading-none">
                    {b.event_date ? new Date(b.event_date + "T00:00:00").getDate() : ""}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-700 truncate">{b.client_name ?? "Unknown client"}</p>
                  <p className="text-xs text-stone-400 truncate">{b.service_type ?? "Service TBD"}</p>
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}

      {(!bookings || bookings.length === 0) && (
        <div className="text-center py-16 text-stone-400">
          <p className="text-4xl mb-3">📅</p>
          <p className="text-sm font-medium text-stone-600">No bookings yet</p>
          <p className="text-xs mt-1">Scan your Gmail inbox to import them automatically.</p>
          <Link
            href="/dashboard/inbox"
            className="inline-block mt-4 text-sm text-stone-900 underline underline-offset-2"
          >
            Scan inbox →
          </Link>
        </div>
      )}
    </div>
  );
}
