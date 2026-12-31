"use client";

import Link from "next/link";
import type { Role } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Spinner } from "./ui";

export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user || user.role !== role) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h1 className="text-xl font-semibold">{role === "host" ? "Host account required" : "Worker account required"}</h1>
        <p className="mt-2 text-slate-500">
          {user ? `You're logged in as a ${user.role}.` : "Please log in to continue."} Try the demo account{" "}
          <span className="font-mono">{role}@demo.com</span>.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Log in
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
