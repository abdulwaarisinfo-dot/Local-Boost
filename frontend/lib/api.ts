// All requests go through the Next.js /api rewrite proxy so the auth cookie
// is same-site and HttpOnly.  Never use NEXT_PUBLIC_API_URL here.
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}
