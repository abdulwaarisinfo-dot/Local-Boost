export interface Category {
  key: string;
  label: string;
}

export const CATEGORIES: Category[] = [
  { key: "restaurant",         label: "Restaurant" },
  { key: "cafe",               label: "Cafe" },
  { key: "bakery",             label: "Bakery" },
  { key: "salon_barber",       label: "Salon or barber" },
  { key: "clinic_doctor",      label: "Clinic or doctor" },
  { key: "dental",             label: "Dental clinic" },
  { key: "pharmacy",           label: "Pharmacy" },
  { key: "gym",                label: "Gym" },
  { key: "clothing",           label: "Clothing store" },
  { key: "grocery",            label: "Grocery or general store" },
  { key: "mobile_electronics", label: "Mobile or electronics shop" },
  { key: "auto_workshop",      label: "Auto workshop" },
  { key: "hotel",              label: "Hotel or guest house" },
  { key: "school",             label: "School or academy" },
  { key: "real_estate",        label: "Real estate" },
  { key: "other",              label: "Other" },
];

/**
 * Maps a raw category string from the database to { key, custom? }.
 * - Exact key match  → { key }
 * - Case-insensitive label match → { key }
 * - No match → { key: "other", custom: raw }
 * - Empty → { key: "" }
 */
export function mapLegacyCategory(raw: string): { key: string; custom?: string } {
  if (!raw) return { key: "" };
  const lower = raw.toLowerCase().trim();
  if (CATEGORIES.some((c) => c.key === lower)) return { key: lower };
  const byLabel = CATEGORIES.find((c) => c.label.toLowerCase() === lower);
  if (byLabel) return { key: byLabel.key };
  return { key: "other", custom: raw };
}
