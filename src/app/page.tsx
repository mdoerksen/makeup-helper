import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-6">
      <div className="max-w-sm w-full text-center space-y-8">
        <div className="space-y-3">
          <p className="text-stone-300 tracking-widest text-lg font-light">✦</p>
          <h1 className="text-2xl font-semibold tracking-widest text-stone-900 uppercase">
            Glam Planner
          </h1>
          <p className="text-stone-400 text-sm leading-relaxed">
            Your inbox, contracts, and calendar — all in one place.
          </p>
        </div>

        <div className="space-y-3">
          <Link
            href="/sign-in"
            className="block w-full bg-stone-900 text-white rounded-xl py-3 text-sm font-medium hover:bg-stone-800 transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="block w-full border border-stone-200 text-stone-700 rounded-xl py-3 text-sm font-medium hover:bg-stone-100 transition-colors"
          >
            Create account
          </Link>
        </div>

        <p className="text-xs text-stone-400">
          Connect Gmail · Parse contracts · Sync to Google Calendar
        </p>
      </div>
    </main>
  );
}
