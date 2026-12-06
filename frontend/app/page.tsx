"use client";

import { useEffect, useState } from "react";

type HealthData = {
  status: string;
  db: string;
};

export default function Home() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
    fetch(`${apiUrl}/health`)
      .then((res) => res.json())
      .then((data: HealthData) => {
        setHealth(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not reach backend");
        setLoading(false);
      });
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="mb-8 text-4xl font-bold">Local Boost</h1>
      {loading && <p className="text-gray-500">Checking backend…</p>}
      {error && (
        <div className="rounded bg-red-100 p-4 text-red-800">
          <p>{error}</p>
        </div>
      )}
      {health && (
        <div className="rounded bg-green-100 p-4 text-green-800">
          <p>
            <span className="font-semibold">status:</span> {health.status}
          </p>
          <p>
            <span className="font-semibold">db:</span> {health.db}
          </p>
        </div>
      )}
    </main>
  );
}
