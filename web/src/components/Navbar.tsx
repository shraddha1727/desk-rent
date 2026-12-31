"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { Logo, VerifiedBadge } from "./ui";

export function Navbar() {
  const { user, logout, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const link = (href: string, label: string) => (
    <Link
      href={href}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
        pathname === href ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1">
          {link("/search", "Find a desk")}
          {user?.role === "worker" && link("/bookings", "My bookings")}
          {user?.role === "host" && link("/host", "Host dashboard")}
          {user?.role === "host" && link("/host/spaces/new", "List a space")}
          {!loading && !user && (
            <>
              {link("/login", "Log in")}
              <Link href="/signup" className="ml-1 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-800">
                Sign up
              </Link>
            </>
          )}
          {user && (
            <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="hidden text-right sm:block">
                <div className="text-sm font-medium leading-tight">{user.name}</div>
                <div className="text-xs capitalize text-slate-500">{user.role}</div>
              </div>
              {user.role === "host" && user.verified && <VerifiedBadge small />}
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="rounded-lg px-2.5 py-1.5 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Log out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
