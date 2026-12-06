"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  created_at: string;
}

export function useAuth(redirectOnFail = true) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    apiFetch("/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setUser(data);
        } else if (redirectOnFail) {
          router.replace("/login");
        }
      })
      .catch(() => {
        if (redirectOnFail) router.replace("/login");
      })
      .finally(() => setLoading(false));
  }, [redirectOnFail, router]);

  return { user, loading };
}
