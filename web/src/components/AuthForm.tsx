"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Role } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { ErrorBox, Logo } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const params = useSearchParams();
  const router = useRouter();
  const { login, signup } = useAuth();
  const [role, setRole] = useState<Role>(params.get("role") === "host" ? "host" : "worker");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = mode === "login" ? await login(email, password) : await signup({ name, email, password, role });
      const next = params.get("next");
      router.push(next || (user.role === "host" ? "/host" : "/search"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const demo = (who: "worker" | "host") => {
    setEmail(`${who}@demo.com`);
    setPassword("password123");
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-6 py-14">
      <div className="card p-8">
        <Logo />
        <h1 className="mt-6 text-2xl font-bold tracking-tight">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "login" ? "Log in to book desks or manage your spaces." : "Book desks near you, or list your own space."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                {(["worker", "host"] as Role[]).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setRole(r)}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${role === r ? "bg-white text-teal-800 shadow-sm" : "text-slate-500"}`}
                  >
                    {r === "worker" ? "I want a desk" : "I have space to list"}
                  </button>
                ))}
              </div>
              <div>
                <label className="label">Full name</label>
                <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            </>
          )}
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <ErrorBox message={error} />
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
        {mode === "login" ? (
          <>
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-3 text-sm">
              <p className="font-medium text-slate-700">Demo accounts (password123)</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => demo("worker")} className="chip chip-off">
                  worker@demo.com
                </button>
                <button type="button" onClick={() => demo("host")} className="chip chip-off">
                  host@demo.com
                </button>
              </div>
            </div>
            <p className="mt-6 text-center text-sm text-slate-500">
              New here?{" "}
              <Link href="/signup" className="font-semibold text-teal-700 hover:underline">
                Create an account
              </Link>
            </p>
          </>
        ) : (
          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-teal-700 hover:underline">
              Log in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
