"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { IconHome, IconInbox, IconCalendar, IconDiamond, IconSparkle } from "@/components/Icons";
import { CursorStars } from "@/components/CursorStars";

const navItems = [
  { href: "/dashboard",           label: "Home",     icon: IconHome     },
  { href: "/dashboard/inbox",     label: "Inbox",    icon: IconInbox    },
  { href: "/dashboard/bookings",  label: "Bookings", icon: IconCalendar },
  { href: "/dashboard/deposits",  label: "Deposits", icon: IconDiamond  },
  { href: "/dashboard/parse",     label: "Parse",    icon: IconSparkle  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="k-bg min-h-screen flex flex-col">
      <CursorStars />

      <header className="k-header sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="font-pixel" style={{ fontSize: "8px", color: "var(--teal)", textShadow: "0 0 8px rgba(57,197,187,0.5)" }}>
              ✦
            </span>
            <span className="font-pixel" style={{ fontSize: "7px", color: "var(--teal)", letterSpacing: "0.2em", textShadow: "0 0 8px rgba(57,197,187,0.4)" }}>
              MIKU MAKEUP
            </span>
          </div>
          <UserButton />
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-5">
        <div className="k-outer">
          {children}
        </div>
      </main>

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
                className={`flex-1 flex flex-col items-center gap-0.5 py-3 text-xs transition-all ${
                  isActive ? "k-teal font-medium" : "k-dim"
                }`}
              >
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
