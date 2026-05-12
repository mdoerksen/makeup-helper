import Link from "next/link";
import Image from "next/image";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <main className="k-bg min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-6">

      {/* Twinkling stars */}
      <div className="absolute inset-0 pointer-events-none select-none">
        {[
          { top: "8%",  left: "12%", cls: "twinkle",      color: "var(--teal)", size: 13 },
          { top: "15%", left: "80%", cls: "twinkle-slow",  color: "var(--pink)", size: 10 },
          { top: "25%", left: "5%",  cls: "twinkle-fast",  color: "var(--sky)",  size: 8  },
          { top: "35%", left: "92%", cls: "twinkle",       color: "var(--teal)", size: 12 },
          { top: "55%", left: "88%", cls: "twinkle-slow",  color: "var(--pink)", size: 9  },
          { top: "70%", left: "7%",  cls: "twinkle-fast",  color: "var(--teal)", size: 11 },
          { top: "80%", left: "75%", cls: "twinkle",       color: "var(--sky)",  size: 8  },
          { top: "90%", left: "20%", cls: "twinkle-slow",  color: "var(--pink)", size: 10 },
          { top: "5%",  left: "50%", cls: "twinkle-fast",  color: "var(--teal)", size: 7  },
          { top: "60%", left: "3%",  cls: "twinkle",       color: "var(--pink)", size: 9  },
          { top: "42%", left: "96%", cls: "twinkle-slow",  color: "var(--sky)",  size: 6  },
          { top: "18%", left: "38%", cls: "twinkle-fast",  color: "var(--teal)", size: 5  },
        ].map((s, i) => (
          <span key={i} className={s.cls} style={{ position: "absolute", top: s.top, left: s.left, fontSize: s.size, color: s.color }}>✦</span>
        ))}
        {[
          { top: "20%", left: "70%", delay: "0.6s" },
          { top: "65%", left: "15%", delay: "1.4s" },
          { top: "78%", left: "85%", delay: "0.9s" },
        ].map((n, i) => (
          <span key={i} className="twinkle-slow" style={{ position: "absolute", top: n.top, left: n.left, fontSize: 16, color: "var(--teal)", opacity: 0.4, animationDelay: n.delay }}>
            {i % 2 === 0 ? "♪" : "♫"}
          </span>
        ))}
      </div>

      {/* Miku — bottom right */}
      <div className="absolute bottom-8 right-0 pointer-events-none select-none z-0 hidden sm:block">
        <Image src="/miku-bunny.png" alt="" width={220} height={280} className="float" style={{ filter: "drop-shadow(0 4px 24px rgba(244,114,182,0.25))" }} />
      </div>

      {/* Main card */}
      <div className="k-card float relative z-10 w-full max-w-sm text-center space-y-7 p-8">
        <span className="absolute top-3 left-3 text-xs k-teal opacity-50">✧</span>
        <span className="absolute top-3 right-3 text-xs k-pink opacity-50">✧</span>
        <span className="absolute bottom-3 left-3 text-xs k-pink opacity-50">✧</span>
        <span className="absolute bottom-3 right-3 text-xs k-teal opacity-50">✧</span>

        <div className="space-y-3">
          <p className="font-vt323 text-2xl k-teal tracking-widest">♪ ✦ ♪</p>
          <h1 className="k-page-title leading-loose">
            MIKU<br />
            <span style={{ color: "var(--pink)", textShadow: "0 0 10px rgba(244,114,182,0.4)" }}>
              MAKEUP
            </span>
          </h1>
          <p className="font-vt323 text-xl k-teal">✦ your bookings, but make it magical</p>
          <p className="font-vt323 text-lg k-muted">inbox · contracts · calendar</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 h-px" style={{ background: "linear-gradient(to right, transparent, rgba(57,197,187,0.3))" }} />
          <span className="text-xs k-teal">✦</span>
          <div className="flex-1 h-px" style={{ background: "linear-gradient(to left, transparent, rgba(57,197,187,0.3))" }} />
        </div>

        <div className="space-y-3">
          <Link href="/sign-in" className="k-btn font-pixel" style={{ fontSize: "8px", letterSpacing: "0.1em" }}>
            SIGN IN
          </Link>
          <Link href="/sign-up" className="k-btn-outline font-pixel" style={{ fontSize: "8px", letterSpacing: "0.1em" }}>
            CREATE ACCOUNT
          </Link>
        </div>
      </div>

      {/* Ticker */}
      <div className="absolute bottom-0 left-0 right-0 overflow-hidden py-1" style={{ borderTop: "1px solid rgba(57,197,187,0.15)", background: "rgba(255,255,255,0.5)" }}>
        <div className="ticker-track whitespace-nowrap font-vt323 text-sm k-dim" style={{ display: "inline-block" }}>
          {Array(2).fill("✦ gmail scan ✦ contract parser ✦ google calendar sync ✦ wix inbox ✦ deposit tracker ✦ booking manager ✦ ").join("")}
        </div>
      </div>
    </main>
  );
}
