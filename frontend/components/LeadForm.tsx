"use client";

import { useState } from "react";
import { BRAND_NAME } from "@/lib/constants";

const CATEGORIES = [
  { value: "", label: "Select a category" },
  { value: "restaurant", label: "Restaurant" },
  { value: "cafe", label: "Café" },
  { value: "bakery", label: "Bakery" },
  { value: "salon_barber", label: "Salon / Barber" },
  { value: "clinic_doctor", label: "Clinic / Doctor" },
  { value: "dental", label: "Dental" },
  { value: "pharmacy", label: "Pharmacy" },
  { value: "gym", label: "Gym" },
  { value: "clothing", label: "Clothing" },
  { value: "grocery", label: "Grocery" },
  { value: "mobile_electronics", label: "Mobile / Electronics" },
  { value: "auto_workshop", label: "Auto Workshop" },
  { value: "hotel", label: "Hotel" },
  { value: "school", label: "School" },
  { value: "real_estate", label: "Real Estate" },
  { value: "other", label: "Other" },
];

type FieldError = { [k: string]: string };

export default function LeadForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errors, setErrors] = useState<FieldError>({});
  const [form, setForm] = useState({
    name: "",
    business_name: "",
    phone: "",
    email: "",
    city: "",
    category: "",
    message: "",
    consent: false,
    website: "", // honeypot — hidden from users
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = (): FieldError => {
    const errs: FieldError = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.business_name.trim()) errs.business_name = "Business name is required";
    if (!form.phone.trim() && !form.email.trim())
      errs.contact = "At least one of phone or email is required";
    if (!form.consent) errs.consent = "Consent is required";
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          business_name: form.business_name.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          city: form.city.trim() || null,
          category: form.category || null,
          message: form.message.trim() || null,
          consent: form.consent,
          website: form.website, // honeypot
        }),
      });

      if (res.ok) {
        setStatus("success");
      } else if (res.status === 429) {
        setStatus("error");
        setErrors({ form: "Too many requests. Please try again later." });
      } else {
        setStatus("error");
        setErrors({ form: "Something went wrong. Please try again." });
      }
    } catch {
      setStatus("error");
      setErrors({ form: "Something went wrong. Please try again." });
    }
  };

  if (status === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="text-center py-10 space-y-3"
        data-testid="lead-form-success"
      >
        <div className="text-3xl" aria-hidden="true">✅</div>
        <p className="font-semibold text-gray-900">Thank you! We&apos;ll be in touch.</p>
        <p className="text-sm text-gray-500">
          We aim to respond within two working days.
        </p>
      </div>
    );
  }

  const inputClass =
    "w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 transition-shadow";
  const errorClass = "text-xs text-red-600 mt-1";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={`${BRAND_NAME} demo request form`}
      data-testid="lead-form"
    >
      {errors.form && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 mb-4"
          data-testid="lead-form-error"
        >
          {errors.form}
        </div>
      )}

      <div className="space-y-4">
        {/* Name */}
        <div>
          <label htmlFor="lead-name" className="block text-sm font-medium text-gray-700 mb-1">
            Your name <span aria-hidden="true" className="text-red-500">*</span>
            <span className="sr-only"> (required)</span>
          </label>
          <input
            id="lead-name"
            name="name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            className={inputClass}
            aria-required="true"
            aria-describedby={errors.name ? "lead-name-error" : undefined}
            aria-invalid={!!errors.name}
          />
          {errors.name && <p id="lead-name-error" className={errorClass}>{errors.name}</p>}
        </div>

        {/* Business name */}
        <div>
          <label htmlFor="lead-biz" className="block text-sm font-medium text-gray-700 mb-1">
            Business name <span aria-hidden="true" className="text-red-500">*</span>
            <span className="sr-only"> (required)</span>
          </label>
          <input
            id="lead-biz"
            name="business_name"
            type="text"
            autoComplete="organization"
            value={form.business_name}
            onChange={handleChange}
            className={inputClass}
            aria-required="true"
            aria-describedby={errors.business_name ? "lead-biz-error" : undefined}
            aria-invalid={!!errors.business_name}
          />
          {errors.business_name && (
            <p id="lead-biz-error" className={errorClass}>{errors.business_name}</p>
          )}
        </div>

        {/* Contact row */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lead-phone" className="block text-sm font-medium text-gray-700 mb-1">
              Phone / WhatsApp
            </label>
            <input
              id="lead-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange}
              className={inputClass}
              aria-describedby={errors.contact ? "lead-contact-error" : undefined}
            />
          </div>
          <div>
            <label htmlFor="lead-email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="lead-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              className={inputClass}
              aria-describedby={errors.contact ? "lead-contact-error" : undefined}
            />
          </div>
        </div>
        {errors.contact && <p id="lead-contact-error" className={errorClass}>{errors.contact}</p>}

        {/* City + Category */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lead-city" className="block text-sm font-medium text-gray-700 mb-1">
              City
            </label>
            <input
              id="lead-city"
              name="city"
              type="text"
              autoComplete="address-level2"
              value={form.city}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-category" className="block text-sm font-medium text-gray-700 mb-1">
              Business type
            </label>
            <select
              id="lead-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={inputClass}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message */}
        <div>
          <label htmlFor="lead-message" className="block text-sm font-medium text-gray-700 mb-1">
            Message <span className="text-gray-600 text-xs font-normal">(optional)</span>
          </label>
          <textarea
            id="lead-message"
            name="message"
            rows={3}
            maxLength={1000}
            value={form.message}
            onChange={handleChange}
            className={`${inputClass} resize-none`}
          />
        </div>

        {/* Honeypot — hidden from humans */}
        <div aria-hidden="true" className="hidden">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={handleChange}
          />
        </div>

        {/* Consent */}
        <div>
          <label className="flex gap-3 items-start cursor-pointer">
            <input
              id="lead-consent"
              name="consent"
              type="checkbox"
              checked={form.consent}
              onChange={handleChange}
              className="mt-0.5 w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-400"
              aria-required="true"
              aria-describedby={errors.consent ? "lead-consent-error" : undefined}
              aria-invalid={!!errors.consent}
            />
            <span className="text-sm text-gray-600">
              I agree to being contacted about {BRAND_NAME}.{" "}
              <span aria-hidden="true" className="text-red-500">*</span>
            </span>
          </label>
          {errors.consent && (
            <p id="lead-consent-error" className={errorClass}>{errors.consent}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full bg-brand-600 text-white py-3 rounded-xl font-semibold hover:bg-brand-700 disabled:opacity-60 transition-colors"
        >
          {status === "loading" ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}
