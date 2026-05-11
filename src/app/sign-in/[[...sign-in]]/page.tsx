import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-stone-50 px-6">
      <SignIn />
    </main>
  );
}
