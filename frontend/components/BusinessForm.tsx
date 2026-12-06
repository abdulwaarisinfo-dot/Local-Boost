"use client";

import { useState } from "react";

export interface BusinessFormData {
  name: string;
  category: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  website: string;
  google_maps_url: string;
  google_review_url: string;
  services: string[];
  service_area: string;
}

const EMPTY: BusinessFormData = {
  name: "",
  category: "",
  address: "",
  city: "",
  country: "",
  phone: "",
  website: "",
  google_maps_url: "",
  google_review_url: "",
  services: [],
  service_area: "",
};

interface Props {
  initial?: Partial<BusinessFormData>;
  onSubmit: (data: BusinessFormData) => Promise<void>;
  submitLabel: string;
}

export default function BusinessForm({ initial = {}, onSubmit, submitLabel }: Props) {
  const [form, setForm] = useState<BusinessFormData>({ ...EMPTY, ...initial });
  const [servicesRaw, setServicesRaw] = useState((initial.services ?? []).join(", "));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: keyof BusinessFormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const services = servicesRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await onSubmit({ ...form, services });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const field = (label: string, key: keyof BusinessFormData, type = "text", required = true) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        required={required}
        value={form[key] as string}
        onChange={(e) => set(key, e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {field("Business name", "name")}
      {field("Category", "category")}
      {field("Address", "address")}
      {field("City", "city")}
      {field("Country", "country")}
      {field("Phone", "phone", "tel")}
      {field("Service area", "service_area")}
      {field("Website", "website", "url", false)}
      {field("Google Maps URL", "google_maps_url", "url", false)}
      {field("Google Review URL (google.com, search.google.com, g.page, maps.app.goo.gl)", "google_review_url", "url", false)}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Services <span className="text-gray-400">(comma-separated)</span>
        </label>
        <input
          type="text"
          value={servicesRaw}
          onChange={(e) => setServicesRaw(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-sm transition-colors"
      >
        {loading ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
