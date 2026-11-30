import Link from "next/link";
import { signIn, signUp } from "@/app/actions";

const MESSAGES: Record<string, string> = {
  invalid: "Wrong email or password.",
  weak: "Use a valid email and a password of at least 8 characters.",
  exists: "You already have an account with this email. Log in below.",
  busy: "Too many sign-ups right now. Wait a minute and try again.",
  signup: "Could not create the account. Try again.",
  confirm: "Check your email to confirm your account, then log in.",
};

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { mode, error, notice } = await searchParams;
  const signup = mode === "signup";
  const message = MESSAGES[String(error ?? notice ?? "")];

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <Link href="/" className="text-2xl font-semibold tracking-tight">pakka.io</Link>
      <h1 className="mt-6 text-lg font-medium">{signup ? "Create your account" : "Log in"}</h1>
      {message && <p role="alert" className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800">{message}</p>}
      <form action={signup ? signUp : signIn} className="mt-4 space-y-3">
        <label className="block text-sm">
          Email
          <input name="email" type="email" required autoComplete="email" className="input mt-1" />
        </label>
        <label className="block text-sm">
          Password
          <input name="password" type="password" required minLength={8}
            autoComplete={signup ? "new-password" : "current-password"} className="input mt-1" />
        </label>
        <button className="btn w-full">{signup ? "Sign up" : "Log in"}</button>
      </form>
      <p className="mt-4 text-sm text-stone-500">
        {signup ? "Have an account? " : "New to pakka.io? "}
        <Link className="underline" href={signup ? "/login" : "/login?mode=signup"}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
