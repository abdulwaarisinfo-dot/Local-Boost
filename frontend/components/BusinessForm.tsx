"use client";

import { useState } from "react";
import { CATEGORIES, mapLegacyCategory } from "@/lib/categories";
import { COUNTRIES, PK_CITIES, getCallingCode } from "@/lib/locations";
import { getServiceSuggestions } from "@/lib/serviceSuggestions";
import TagInput from "@/components/TagInput";
import Combobox from "@/components/Combobox";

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

interface Props {
  initial?: Partial<BusinessFormData>;
  onSubmit: (data: BusinessFormData) => Promise<void>;
  submitLabel: string;
}

const INPUT =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white";

// Visual-only markers: rendered via CSS ::before so they appear in the browser
// but have no DOM text content. That way textContent (and therefore
// getByLabel's accessible-name matching) sees nothing after the label text,
// giving accessible names like "Business name" with no trailing characters.
const Req = () => (
  <span
    aria-hidden="true"
    className="text-red-500 ml-0.5 before:content-['*']"
  />
);
const Opt = () => (
  <span
    aria-hidden="true"
    className="text-gray-400 font-normal text-xs ml-1 before:content-['(optional)']"
  />
);

// 11 fields counted for completeness: 5 required + 6 optional
// Required: name, category, country, city, googleReviewUrl
// Optional: address, website, googleMapsUrl, phone, serviceArea, services
const TOTAL_FIELDS = 11;

export default function BusinessForm({ initial = {}, onSubmit, submitLabel }: Props) {
  // === CATEGORY (Part 1) ===
  const initCat = mapLegacyCategory(initial.category ?? "");
  const [categoryKey, setCategoryKey] = useState(initCat.key);
  const [categoryCustom, setCategoryCustom] = useState(initCat.custom ?? "");

  // === LOCATION (Part 2) ===
  const initCountry = initial.country ?? "Pakistan";
  const initCity = initial.city ?? "";
  const isPkInit = initCountry === "Pakistan";
  const [country, setCountryState] = useState(initCountry);
  const [pkCity, setPkCity] = useState(
    isPkInit && PK_CITIES.includes(initCity) ? initCity : isPkInit ? "Other" : ""
  );
  const [cityFreeText, setCityFreeText] = useState(
    isPkInit && !PK_CITIES.includes(initCity) ? initCity : !isPkInit ? initCity : ""
  );

  function setCountry(name: string) {
    setCountryState(name);
    setPkCity("");
    setCityFreeText("");
  }

  // === PHONE (Part 3) ===
  function parsePhone(raw: string, code: string) {
    if (!raw) return "";
    if (code && raw.startsWith(code)) return raw.slice(code.length).replace(/\D/g, "");
    return raw.replace(/\D/g, "");
  }
  const initCode = getCallingCode(initCountry);
  const [phoneCode, setPhoneCodeState] = useState(initCode);
  const [phoneNational, setPhoneNational] = useState(() =>
    parsePhone(initial.phone ?? "", initCode)
  );
  const [phoneError, setPhoneError] = useState("");

  function setCountryWithPhone(name: string) {
    setCountry(name);
    const code = getCallingCode(name);
    setPhoneCodeState(code);
  }

  // === SIMPLE FIELDS ===
  const [name, setName] = useState(initial.name ?? "");
  const [address, setAddress] = useState(initial.address ?? "");
  const [website, setWebsite] = useState(initial.website ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initial.google_maps_url ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initial.google_review_url ?? "");
  const [serviceArea, setServiceArea] = useState(initial.service_area ?? "");

  // === SERVICES (Part 6: TagInput) ===
  const [services, setServices] = useState<string[]>(initial.services ?? []);

  // === GOOGLE REVIEW URL (Part 5) ===
  // Kept in sync with backend/app/schemas/business.py _ALLOWED_REVIEW_HOSTS
  const ALLOWED_REVIEW_HOSTS = [
    "google.com",
    "www.google.com",
    "search.google.com",
    "g.page",
    "maps.app.goo.gl",
  ];
  const [reviewHelpOpen, setReviewHelpOpen] = useState(false);
  const [reviewUrlError, setReviewUrlError] = useState("");

  function validateReviewUrl(url: string) {
    if (!url) { setReviewUrlError(""); return; }
    try {
      const host = new URL(url).hostname;
      const ok = ALLOWED_REVIEW_HOSTS.some((h) => host === h || host.endsWith("." + h));
      setReviewUrlError(ok ? "" : "That doesn't look like a Google review link. Check the accepted domains below.");
    } catch {
      setReviewUrlError("Enter a valid URL starting with https://");
    }
  }

  // === UI STATE ===
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const category =
      categoryKey === "other" ? categoryCustom.trim() || "other" : categoryKey;
    // Phone validation — skip if empty (field is optional)
    const digits = phoneNational.replace(/\D/g, "");
    if (digits.length > 0 && (digits.length < 7 || digits.length > 15)) {
      setPhoneError("Enter a valid national phone number (7–15 digits)");
      setLoading(false);
      return;
    }
    setPhoneError("");
    const phone = digits.length > 0 ? (phoneCode ? phoneCode + digits : digits) : "";

    try {
      await onSubmit({
        name,
        category,
        address,
        city,
        country,
        phone,
        website,
        google_maps_url: googleMapsUrl,
        google_review_url: googleReviewUrl,
        services,
        service_area: serviceArea,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  // === COMPLETENESS (item 5): all 11 fields ===
  // Required fields (5): only count if filled
  const city =
    country === "Pakistan"
      ? pkCity === "Other" ? cityFreeText.trim() : pkCity
      : cityFreeText.trim();

  const ALL_FIELDS = [
    // required
    name.trim(),
    categoryKey,
    country,
    city,
    googleReviewUrl,
    // optional
    address,
    website,
    googleMapsUrl,
    phoneNational.trim(),
    serviceArea,
    services.join(""),
  ];
  const filledCount = ALL_FIELDS.filter(Boolean).length;
  const completePct = Math.round((filledCount / TOTAL_FIELDS) * 100);

  const COUNTRY_NAMES = COUNTRIES.map((c) => c.name);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Completeness indicator */}
      <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
        <div className="flex justify-between text-xs text-blue-700 mb-1.5">
          <span
            id="bf-completeness"
            aria-live="polite"
          >
            Profile {filledCount} of {TOTAL_FIELDS} complete
          </span>
          <span className="font-semibold">{completePct}%</span>
        </div>
        <div className="w-full bg-blue-100 rounded-full h-1.5">
          <div
            className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${completePct}%` }}
          />
        </div>
        {!googleReviewUrl && (
          <p className="text-xs text-amber-600 mt-1.5">
            ⚠ Google Review URL is required for the customer review card to work.
          </p>
        )}
        {completePct < 100 && googleReviewUrl && (
          <p className="text-xs text-blue-500 mt-1.5">
            Fields marked <span className="text-red-500 font-bold">*</span> are required. Fill optional fields to help customers find you.
          </p>
        )}
      </div>

      {/* Business name */}
      <div>
        <label htmlFor="bf-name" className="block text-sm font-medium text-gray-700 mb-1">
          Business name<Req />
        </label>
        <input
          id="bf-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Al-Madina Cafe"
          className={INPUT}
        />
      </div>

      {/* Category */}
      <div>
        <label htmlFor="bf-category" className="block text-sm font-medium text-gray-700 mb-1">
          Category<Req />
        </label>
        <select
          id="bf-category"
          required
          value={categoryKey}
          onChange={(e) => setCategoryKey(e.target.value)}
          className={INPUT}
        >
          <option value="">Select a category…</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        {categoryKey === "other" && (
          <input
            id="bf-category-custom"
            type="text"
            required
            value={categoryCustom}
            onChange={(e) => setCategoryCustom(e.target.value)}
            placeholder="Describe your business type, e.g. Paan shop"
            className={`${INPUT} mt-2`}
            aria-label="Custom category"
          />
        )}
      </div>

      {/* Country — searchable combobox */}
      <div>
        <label htmlFor="bf-country" className="block text-sm font-medium text-gray-700 mb-1">
          Country<Req />
        </label>
        <Combobox
          id="bf-country"
          value={country}
          onChange={setCountryWithPhone}
          options={COUNTRY_NAMES}
          placeholder="Search country…"
          required
          className={INPUT}
        />
      </div>

      {/* City */}
      <div>
        <label htmlFor="bf-city" className="block text-sm font-medium text-gray-700 mb-1">
          City<Req />
        </label>
        {country === "Pakistan" ? (
          <>
            <Combobox
              id="bf-city"
              value={pkCity}
              onChange={setPkCity}
              options={[...PK_CITIES, "Other"]}
              placeholder="Search city…"
              required
              className={INPUT}
            />
            {pkCity === "Other" && (
              <input
                id="bf-city-custom"
                type="text"
                required
                value={cityFreeText}
                onChange={(e) => setCityFreeText(e.target.value)}
                placeholder="Enter your city name"
                className={`${INPUT} mt-2`}
                aria-label="Custom city"
              />
            )}
          </>
        ) : (
          <input
            id="bf-city"
            type="text"
            required
            value={cityFreeText}
            onChange={(e) => setCityFreeText(e.target.value)}
            placeholder="City"
            className={INPUT}
          />
        )}
      </div>

      {/* Address */}
      <div>
        <label htmlFor="bf-address" className="block text-sm font-medium text-gray-700 mb-1">
          Address<Opt />
        </label>
        <input
          id="bf-address"
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Street and area, e.g. Susan Road, Madina Town"
          className={INPUT}
        />
      </div>

      {/* Phone */}
      <div>
        <label htmlFor="bf-phone" className="block text-sm font-medium text-gray-700 mb-1">
          Phone<Opt />
        </label>
        <div className="flex gap-2">
          <select
            value={phoneCode}
            onChange={(e) => setPhoneCodeState(e.target.value)}
            className="border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-28 shrink-0"
            aria-label="Calling code"
          >
            {COUNTRIES.filter((c) => c.callingCode).map((c) => (
              <option key={c.code} value={c.callingCode}>
                {c.callingCode} {c.code}
              </option>
            ))}
          </select>
          <input
            id="bf-phone"
            type="tel"
            value={phoneNational}
            onChange={(e) => setPhoneNational(e.target.value)}
            placeholder="300 1234567"
            className={`${INPUT} flex-1`}
          />
        </div>
        {phoneError && <p className="text-xs text-red-600 mt-1">{phoneError}</p>}
      </div>

      {/* Service area */}
      <div>
        <label htmlFor="bf-service-area" className="block text-sm font-medium text-gray-700 mb-1">
          Service area<Opt />
        </label>
        <input
          id="bf-service-area"
          type="text"
          value={serviceArea}
          onChange={(e) => setServiceArea(e.target.value)}
          placeholder="Areas you serve, e.g. Madina Town, Peoples Colony"
          className={INPUT}
        />
        <p className="text-xs text-gray-400 mt-1">
          Neighbourhoods or districts your business covers.
        </p>
      </div>

      {/* Website */}
      <div>
        <label htmlFor="bf-website" className="block text-sm font-medium text-gray-700 mb-1">
          Website<Opt />
        </label>
        <input
          id="bf-website"
          type="url"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="https://yourbusiness.com"
          className={INPUT}
        />
      </div>

      {/* Google Maps URL */}
      <div>
        <label htmlFor="bf-maps-url" className="block text-sm font-medium text-gray-700 mb-1">
          Google Maps URL<Opt />
        </label>
        <input
          id="bf-maps-url"
          type="url"
          value={googleMapsUrl}
          onChange={(e) => setGoogleMapsUrl(e.target.value)}
          placeholder="Paste the Share link from Google Maps"
          className={INPUT}
        />
        <p className="text-xs text-gray-400 mt-1">
          Open Google Maps, tap Share, and paste the link here.
        </p>
      </div>

      {/* Google Review URL — Part 5 */}
      <div>
        <label htmlFor="bf-review-url" className="block text-sm font-medium text-gray-700 mb-1">
          Google Review URL<Req />
        </label>
        <input
          id="bf-review-url"
          type="url"
          required
          value={googleReviewUrl}
          onChange={(e) => { setGoogleReviewUrl(e.target.value); validateReviewUrl(e.target.value); }}
          onBlur={(e) => validateReviewUrl(e.target.value)}
          placeholder="Paste the link from Google Business Profile → Get more reviews"
          className={`${INPUT} ${reviewUrlError ? "border-red-400 focus:ring-red-400" : ""}`}
        />
        {reviewUrlError && (
          <p className="text-xs text-red-600 mt-1">{reviewUrlError}</p>
        )}
        {!reviewUrlError && (
          <p className="text-xs text-gray-400 mt-1">
            Accepted: google.com, search.google.com, g.page, maps.app.goo.gl
          </p>
        )}
        {googleReviewUrl && !reviewUrlError && (
          <a
            href={googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 text-xs text-blue-600 underline hover:text-blue-800"
          >
            Test link ↗
          </a>
        )}
        <button
          type="button"
          onClick={() => setReviewHelpOpen((o) => !o)}
          className="mt-2 flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
        >
          <span>{reviewHelpOpen ? "▾" : "▸"}</span>
          How do I find this link?
        </button>
        {reviewHelpOpen && (
          <ol className="mt-2 ml-4 space-y-1 text-xs text-gray-600 list-decimal">
            <li>Go to <strong>Google Business Profile</strong> (business.google.com).</li>
            <li>Select your business, then click <strong>Ask for reviews</strong>.</li>
            <li>Copy the short link shown in the pop-up.</li>
            <li>Paste it in the field above.</li>
          </ol>
        )}
      </div>

      {/* Services — Part 6: TagInput */}
      <div>
        <label htmlFor="bf-services" className="block text-sm font-medium text-gray-700 mb-1">
          Services<Opt />
        </label>
        <TagInput
          id="bf-services"
          tags={services}
          onChange={setServices}
          suggestions={getServiceSuggestions(categoryKey)}
          max={15}
          placeholder="e.g. Coffee, Breakfast — press Enter or comma"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
      >
        {loading ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
