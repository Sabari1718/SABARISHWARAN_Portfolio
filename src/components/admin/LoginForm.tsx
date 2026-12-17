"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { api } from "./api";
import { Button, inputClass } from "./ui";
import { cn } from "@/lib/utils";

/** The admin sign-in form. There is no registration: accounts are created on the server (npm run admin:create). */
export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("POST", "/api/admin/auth/login", { email: email.trim(), password });
      setPassword("");
      // a full page load, so the panel renders with the new session
      window.location.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-describedby={error ? "login-error" : undefined}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-email" className="text-[0.8rem] font-semibold text-white/85">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          className={inputClass}
          aria-invalid={Boolean(error) || undefined}
          disabled={busy}
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-password" className="text-[0.8rem] font-semibold text-white/85">
          Password
        </label>
        <div className="relative">
          <input
            id="login-password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            className={cn(inputClass, "pr-11")}
            aria-invalid={Boolean(error) || undefined}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      {error ? (
        <p id="login-error" role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-[0.84rem] text-red-200 ring-1 ring-red-500/30 ring-inset">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="primary" loading={busy} icon={<LogIn className="size-4" />} className="h-11 w-full">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
