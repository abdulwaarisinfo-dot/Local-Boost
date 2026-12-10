"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { AuthUser } from "@/hooks/useAuth";

export interface Crumb {
  label: string;
  href?: string;
}

interface Props {
  children: React.ReactNode;
  user?: AuthUser | null;
  breadcrumbs?: Crumb[];
}

export default function AppShell({ children, user, breadcrumbs = [] }: Props) {
  const router = useRouter();

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-gray-50 print:bg-white">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="font-semibold text-gray-900 text-sm tracking-tight hover:text-blue-600 transition-colors"
          >
            Local Boost
          </Link>
          <div className="flex items-center gap-4 min-w-0">
            {user?.email && (
              <span className="text-xs text-gray-400 truncate hidden sm:block max-w-[200px]">
                {user.email}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-gray-500 hover:text-red-600 transition-colors whitespace-nowrap"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {breadcrumbs.length > 0 && (
        <div className="bg-white border-b border-gray-100 print:hidden">
          <nav
            aria-label="Breadcrumb"
            className="max-w-5xl mx-auto px-4 sm:px-6 h-9 flex items-center gap-1.5 text-xs overflow-x-auto"
          >
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5 text-gray-400 whitespace-nowrap">
                {i > 0 && <span aria-hidden="true">/</span>}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-blue-600 transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-gray-700 font-medium">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 print:p-0 print:max-w-none print:mx-0">{children}</main>
    </div>
  );
}
