import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DatabaseZap, KeyRound, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminAuth } from "@/lib/server/auth";
import { db, hasDatabase } from "@/lib/server/db";

export const metadata: Metadata = { title: "Sign in" };

/** Only a path inside the panel may follow sign-in (never another site). */
const safeNext = (v: unknown) => (typeof v === "string" && /^\/admin(\/[\w-]+)*\/?$/.test(v) && !v.startsWith("/admin/login") ? v : "/admin");

type State = "ready" | "no-database" | "no-admin" | "unreachable";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  let state: State = "ready";
  let signedIn = false;
  if (!hasDatabase()) state = "no-database";
  else {
    try {
      signedIn = Boolean(await getAdminAuth());
      if (!signedIn && (await db().adminUser.count()) === 0) state = "no-admin";
    } catch (error) {
      console.error("[admin login]", error);
      state = "unreachable";
    }
  }
  if (signedIn) redirect(next);

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#050405] px-4 py-10 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,rgba(229,9,36,0.22),transparent_70%),radial-gradient(40%_35%_at_100%_100%,rgba(87,11,21,0.4),transparent_70%)]"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-7 text-center">
          <p className="font-display text-[3rem] leading-none tracking-[0.05em] text-accent drop-shadow-[0_0_22px_rgba(229,9,36,0.55)]">SABARI</p>
          <p className="mt-2 text-[0.7rem] font-extrabold tracking-[0.32em] text-white/55 uppercase">Portfolio CMS</p>
        </div>
        <div className="rounded-3xl bg-[linear-gradient(160deg,rgba(255,255,255,0.07),rgba(255,255,255,0.02))] p-6 shadow-[0_40px_120px_-40px_rgba(229,9,36,0.5)] ring-1 ring-white/10 backdrop-blur-xl ring-inset sm:p-7">
          {state === "ready" ? (
            <>
              <h1 className="mb-1 text-[1.25rem] font-extrabold">Admin sign-in</h1>
              <p className="mb-6 text-[0.84rem] text-muted">Only the site owner can sign in here.</p>
              <LoginForm next={next} />
            </>
          ) : (
            <Setup state={state} />
          )}
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[0.72rem] text-white/35">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Sessions end after 8 hours without activity.
        </p>
      </div>
    </main>
  );
}

function Setup({ state }: { state: Exclude<State, "ready"> }) {
  const code = "rounded-md bg-black/50 px-1.5 py-0.5 font-mono text-[0.78rem] text-white/85";
  if (state === "no-admin") {
    return (
      <div>
        <KeyRound className="mb-3 size-6 text-accent-2" aria-hidden="true" />
        <h1 className="text-[1.15rem] font-extrabold">Create the admin account</h1>
        <p className="mt-2 text-[0.85rem] leading-relaxed text-muted">There is no public registration. On the computer or server that runs the site, open a terminal in the project folder and run:</p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 text-[0.76rem] leading-relaxed text-white/85 ring-1 ring-white/10">npm run admin:create -- --email you@example.com --name &quot;Your Name&quot;</pre>
        <p className="mt-3 text-[0.8rem] leading-relaxed text-white/50">
          It asks for a password (at least 12 characters) and stores only a scrypt hash. Then reload this page. Set <code className={code}>ADMIN_PASSWORD</code> instead of typing it when running non-interactively.
        </p>
      </div>
    );
  }
  return (
    <div>
      <DatabaseZap className="mb-3 size-6 text-amber-300" aria-hidden="true" />
      <h1 className="text-[1.15rem] font-extrabold">{state === "no-database" ? "Database not configured" : "Database unreachable"}</h1>
      {state === "no-database" ? (
        <p className="mt-2 text-[0.85rem] leading-relaxed text-muted">
          Set <code className={code}>DATABASE_URL</code> in the environment (see <code className={code}>.env.example</code>), run <code className={code}>npm run db:deploy</code>, then reload this page.
        </p>
      ) : (
        <p className="mt-2 text-[0.85rem] leading-relaxed text-muted">
          The CMS database can’t be reached right now. Make sure it is running (local database: <code className={code}>npm run db:start</code>) and reload this page.
        </p>
      )}
    </div>
  );
}
