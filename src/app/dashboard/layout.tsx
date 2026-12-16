"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { IconHome, IconInbox, IconCalendar, IconDiamond, IconSparkle } from "@/components/Icons";
import { CursorStars } from "@/components/CursorStars";
import { HeartFrame } from "@/components/HeartFrame";

const navItems = [
  { href: "/dashboard",           label: "Home",     icon: IconHome,     tip: "home ♡"     },
  { href: "/dashboard/inbox",     label: "Inbox",    icon: IconInbox,    tip: "inbox ✦"    },
  { href: "/dashboard/bookings",  label: "Bookings", icon: IconCalendar, tip: "bookings ✿" },
  { href: "/dashboard/deposits",  label: "Deposits", icon: IconDiamond,  tip: "deposits ☆" },
  { href: "/dashboard/parse",     label: "Parse",    icon: IconSparkle,  tip: "parse ♪"    },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="k-bg min-h-screen flex flex-col">
      <CursorStars />

      {/* Header */}
      <header className="k-header sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Blinking online dot */}
            <span className="w-2 h-2 rounded-full blink" style={{ background: "var(--teal)", boxShadow: "0 0 6px var(--teal)", display: "inline-block" }} />
            <span className="font-pixel" style={{ fontSize: "10px", color: "var(--teal)", letterSpacing: "0.2em", textShadow: "0 0 8px rgba(57,197,187,0.4)" }}>
              MIKU MAKEUP
            </span>
          </div>
          {/* Profile pic with heart frame */}
          <div className="relative flex items-center justify-center" style={{ width: 40, height: 40 }}>
            <UserButton />
            <HeartFrame size={58} />
          </div>
        </div>
      </header>

      {/* Ticker strip */}
      <div className="overflow-hidden py-1.5" style={{ background: "rgba(255,255,255,0.5)", borderBottom: "1px solid rgba(244,114,182,0.15)" }}>
        <div className="ticker-track whitespace-nowrap font-vt323 text-sm" style={{ display: "inline-block", color: "var(--pink)", opacity: 0.7 }}>
          {Array(2).fill("♡ miku makeup ♡ · ✦ kiriko main forever ✦ · ☆ nesta is the best cat in the world ☆ · ♪ ashe and bob are an iconic duo ♪ · ♡ iced coffee is not optional ♡ · ✿ julian is literally the sweetest ✿ · ☆ miffy said be soft and kind ☆ · ✦ kiriko kunai never misses ✦ · ♡ iced matcha counts as hydration ♡ · ♪ nesta probably knocked something over just now ♪ · ☆ ashe said slay and i agree ☆ · ✿ miffy is a whole lifestyle ✿ · ♡ julian appreciation moment ♡ · ✦ stay glam bestie ✦ · ").join("")}
        </div>
      </div>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-5">
        <div className="k-outer">
          {children}

          {/* Footer */}
          <div className="k-divider mt-6">♡ ✦ ♡</div>
          <p className="text-center font-vt323 text-sm mt-2" style={{ color: "var(--pink)", opacity: 0.5 }}>
            made with ♡ by miku makeup · stay glam bestie ✦
          </p>
        </div>
      </main>

      {/* Cozy Miku — fixed right side, close to the card */}
      {/* ↓ Change the 360px number to move her left/right. Bigger = further right from center */}
      <div className="fixed bottom-16 z-20 pointer-events-none select-none hidden lg:block opacity-50"
        style={{ left: "calc(50% + 320px)" }}>
        <Image
          src="/miku-cozy.png"
          alt=""
          width={300}
          height={300}
          style={{ width: "300px", height: "auto" }}
          priority
          sizes="300px"
        />
      </div>

      {/* Nav */}
      <nav className="k-nav sticky bottom-0 z-10">
        <div className="max-w-2xl mx-auto px-2 flex">
          {navItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`k-nav-item flex-1 flex flex-col items-center gap-0.5 py-3 text-xs transition-all ${
                  isActive ? "k-teal font-medium" : "k-dim"
                }`}
              >
                <span className="k-tooltip">{item.tip}</span>
                <Icon className={`w-[18px] h-[18px] ${isActive ? "stroke-[1.75]" : "stroke-[1.25]"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
