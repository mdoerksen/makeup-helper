import { auth } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
import { IconInbox, IconSparkle, IconCalendar } from "@/components/Icons";

export default async function DashboardPage() {
  const { userId } = await auth();

  const { data: bookings } = await supabase
    .from("bookings").select("*")
    .eq("user_id", userId).eq("status", "confirmed")
    .order("event_date", { ascending: true });

  const { data: threads } = await supabase
    .from("email_threads").select("*")
    .eq("user_id", userId).eq("needs_reply", true).eq("processed", true);

  const upcomingBookings = (bookings ?? []).filter(
    (b) => b.event_date && new Date(b.event_date) >= new Date()
  );
  const nextBooking  = upcomingBookings[0];
  const unreplied    = (threads ?? []).length;

  return (
    <div className="space-y-5 fade-up">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="k-page-title">HEYY BESTIE ✦</h1>
          <p className="font-vt323 text-lg k-muted mt-0.5">here&apos;s the tea for today</p>
        </div>
        <Image
          src="/miku-cozy.png"
          alt="cozy miku"
          width={90}
          height={90}
          className="shrink-0 select-none pointer-events-none"
          style={{ filter: "drop-shadow(0 2px 12px rgba(57,197,187,0.2))" }}
        />
      </div>

      {unreplied > 0 && (
        <Link href="/dashboard/inbox">
          <div className="k-alert-warn flex items-center justify-between hover:opacity-90 transition-opacity">
            <div>
              <p className="text-sm font-medium" style={{ color: "#9d174d" }}>
                ghosting alert — {unreplied} email{unreplied !== 1 ? "s" : ""} need a reply
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--amber)" }}>tap to see who&apos;s waiting ✦</p>
            </div>
            <span style={{ color: "var(--amber)" }}>→</span>
          </div>
        </Link>
      )}

      {nextBooking ? (
        <div className="k-card p-4 space-y-1">
          <p className="k-section-title">✦ up next</p>
          <p className="text-base font-semibold k-text">{nextBooking.client_name ?? "Client"}</p>
          <p className="text-sm k-muted">{nextBooking.service_type ?? "Makeup"}</p>
          <p className="text-sm k-dim">
            {nextBooking.event_date
              ? new Date(nextBooking.event_date + "T00:00:00").toLocaleDateString("en-US", {
                  weekday: "long", month: "long", day: "numeric",
                })
              : "Date TBD"}
            {nextBooking.event_time ? ` · ${nextBooking.event_time.slice(0, 5)}` : ""}
          </p>
          {nextBooking.location && <p className="text-xs k-dim">{nextBooking.location}</p>}
        </div>
      ) : (
        <div className="k-card p-8 text-center">
          <p className="text-sm k-dim">clean slate bestie ✦ scan your inbox to import bookings</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { value: upcomingBookings.length, label: "upcoming", color: "var(--teal)" },
          { value: bookings?.length ?? 0,   label: "total",    color: "var(--sky)"  },
          { value: unreplied,               label: "need reply", color: "var(--amber)" },
        ].map((stat) => (
          <div key={stat.label} className="k-card p-3 text-center">
            <p className="text-2xl font-semibold" style={{ color: stat.color }}>{stat.value}</p>
            <p className="text-xs k-dim mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="k-section-title">✦ quick actions</p>
        {[
          { href: "/dashboard/inbox",    Icon: IconInbox,    title: "scan the inbox",            sub: "who hasn't replied? who needs you? let's see." },
          { href: "/dashboard/parse",    Icon: IconSparkle,  title: "spill the tea",              sub: "paste a message or drop a contract — we'll handle the rest" },
          { href: "/dashboard/bookings", Icon: IconCalendar, title: "your client lineup",         sub: "see everyone who's booked you up" },
        ].map((a) => (
          <Link key={a.href} href={a.href} className="k-card flex items-center gap-3 p-4 hover:opacity-80 transition-opacity">
            <a.Icon className="w-5 h-5 shrink-0 k-teal" />
            <div>
              <p className="text-sm font-medium k-text">{a.title}</p>
              <p className="text-xs k-dim">{a.sub}</p>
            </div>
            <span className="ml-auto k-dim text-sm">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
