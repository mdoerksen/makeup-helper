"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { IconHome, IconInbox, IconCalendar, IconDiamond, IconSparkle } from "@/components/Icons";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: IconHome },
  { href: "/dashboard/inbox", label: "Inbox", icon: IconInbox },
  { href: "/dashboard/bookings", label: "Bookings", icon: IconCalendar },
  { href: "/dashboard/deposits", label: "Deposits", icon: IconDiamond },
  { href: "/dashboard/parse", label: "Parse", icon: IconSparkle },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="bg-white border-b border-stone-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base tracking-widest text-stone-400 font-light">✦</span>
            <span className="font-semibold text-stone-900 text-sm tracking-wide">GLAM PLANNER</span>
          </div>
          <UserButton />
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {children}
      </main>

      <nav className="bg-white border-t border-stone-100 sticky bottom-0 z-10">
        <div className="max-w-2xl mx-auto px-2 flex">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center gap-0.5 py-3 text-xs transition-colors ${
                  isActive
                    ? "text-stone-900"
                    : "text-stone-350 hover:text-stone-500"
                }`}
                style={{ color: isActive ? undefined : "#b5ada6" }}
              >
                <Icon className={`w-[18px] h-[18px] ${isActive ? "stroke-[1.75]" : "stroke-[1.25]"}`} />
                <span className={isActive ? "font-medium" : ""}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
