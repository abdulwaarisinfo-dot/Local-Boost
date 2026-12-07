"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    apiFetch("/auth/me")
      .then((r) => router.replace(r.ok ? "/dashboard" : "/login"))
      .catch(() => router.replace("/login"));
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <p className="text-sm text-gray-400">Loading…</p>
    </div>
  );
}
