"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";

interface Chip {
  id: string;
  en: string;
  ur: string;
}

interface SentenceStarter {
  en: string;
  ur: string;
}

interface ReviewData {
  business_name: string;
  city: string;
  google_review_url: string;
  chips: Chip[];
  sentence_starters: SentenceStarter[];
}

type Lang = "en" | "ur";

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Instagram|FBAN|FBAV|WhatsApp|Line/i.test(navigator.userAgent);
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // iOS fallback
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

function fireEvent(slug: string, type: "open" | "copy" | "skip" | "whatsapp") {
  apiFetch(`/public/review-links/${slug}/event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type }),
  }).catch(() => {});
}

export default function ReviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<ReviewData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [selectedChips, setSelectedChips] = useState<Set<string>>(new Set());
  const [text, setText] = useState("");
  const [inApp, setInApp] = useState(false);
  const [inAppDismissed, setInAppDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const openedRef = useRef(false);

  useEffect(() => {
    setInApp(isInAppBrowser());
    apiFetch(`/public/review-links/${slug}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then((d: ReviewData | null) => {
        if (!d) return;
        setData(d);
        // detect preferred language from browser
        const pref = navigator.language?.toLowerCase() ?? "";
        if (pref.startsWith("ur")) setLang("ur");
        fireEvent(slug, "open");
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  function toggleChip(id: string) {
    setSelectedChips((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function applyStarter(starter: SentenceStarter) {
    const phrase = lang === "ur" ? starter.ur : starter.en;
    setText((prev) => (prev ? prev + " " + phrase : phrase));
  }

  function buildReviewText(): string {
    if (!data) return "";
    const chipLabels = data.chips
      .filter((c) => selectedChips.has(c.id))
      .map((c) => (lang === "ur" ? c.ur : c.en))
      .join(", ");
    return [chipLabels, text].filter(Boolean).join(". ").trim();
  }

  // iOS-safe: open tab synchronously first, copy after
  function handleCopyAndContinue() {
    if (!data) return;
    // Open target tab synchronously (before any await) to avoid iOS pop-up block
    const tab = window.open(data.google_review_url, "_blank");
    const review = buildReviewText();
    copyText(review).catch(() => {});
    fireEvent(slug, "copy");
    setCopied(true);
    if (!openedRef.current) {
      openedRef.current = true;
      // If window.open was blocked (tab is null), navigate directly
      if (!tab) {
        window.location.href = data.google_review_url;
      }
    }
  }

  function handleSkip() {
    if (!data) return;
    fireEvent(slug, "skip");
    window.location.href = data.google_review_url;
  }

  function handleWhatsApp() {
    if (!data) return;
    fireEvent(slug, "whatsapp");
    const review = buildReviewText();
    const text = encodeURIComponent(
      (lang === "ur"
        ? `${data.business_name} کے بارے میں میری رائے:\n\n${review}\n\n${data.google_review_url}`
        : `My review of ${data.business_name}:\n\n${review}\n\nLeave your review: ${data.google_review_url}`)
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }

  const isRtl = lang === "ur";
  const dir = isRtl ? "rtl" : "ltr";

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <p className="text-gray-500">Review link not found.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <p className="text-gray-400">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir={dir}>
      {/* In-app browser banner */}
      {inApp && !inAppDismissed && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-start gap-3">
          <span className="text-amber-700 text-sm flex-1">
            {lang === "ur"
              ? "بہتر تجربے کے لیے یہ لنک اپنے ڈیفالٹ براؤزر میں کھولیں۔"
              : "For the best experience, open this link in your default browser."}
          </span>
          <button
            onClick={() => setInAppDismissed(true)}
            className="text-amber-500 hover:text-amber-700 font-bold text-lg leading-none"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {/* Header + language toggle */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{data.business_name}</h1>
            <p className="text-sm text-gray-500">{data.city}</p>
          </div>
          <button
            onClick={() => setLang((l) => (l === "en" ? "ur" : "en"))}
            className="shrink-0 text-xs font-medium border border-gray-300 rounded-full px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors"
          >
            {lang === "en" ? "اردو" : "English"}
          </button>
        </div>

        {/* Prompt */}
        <p className="text-gray-700 text-sm">
          {lang === "ur"
            ? "آپ کا تجربہ کیسا رہا؟ نیچے موضوع منتخب کریں:"
            : "How was your experience? Choose what to mention:"}
        </p>

        {/* Chips */}
        <div className="flex flex-wrap gap-2">
          {data.chips.map((chip) => {
            const active = selectedChips.has(chip.id);
            return (
              <button
                key={chip.id}
                onClick={() => toggleChip(chip.id)}
                className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                  active
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
                }`}
              >
                {lang === "ur" ? chip.ur : chip.en}
              </button>
            );
          })}
        </div>

        {/* Sentence starters */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">
            {lang === "ur" ? "جملہ شروع کریں" : "Sentence starters"}
          </p>
          <div className="flex flex-wrap gap-2">
            {data.sentence_starters.map((s, i) => (
              <button
                key={i}
                onClick={() => applyStarter(s)}
                className="text-xs px-3 py-1.5 rounded-full border border-dashed border-gray-400 text-gray-600 hover:border-blue-400 hover:text-blue-700 transition-colors"
              >
                {lang === "ur" ? s.ur : s.en}
              </button>
            ))}
          </div>
        </div>

        {/* Text area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          dir={dir}
          placeholder={
            lang === "ur"
              ? "اپنی رائے یہاں لکھیں (اختیاری)…"
              : "Write your thoughts here (optional)…"
          }
          rows={4}
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
        />

        {/* Copy hint after first copy */}
        {copied && (
          <p className="text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">
            {lang === "ur"
              ? "کاپی ہو گیا! گوگل پر پیسٹ کریں ✓"
              : "Copied! Paste it into the Google review box ✓"}
          </p>
        )}

        {/* Primary CTA */}
        <button
          onClick={handleCopyAndContinue}
          className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-base py-4 rounded-xl transition-all"
        >
          {lang === "ur" ? "کاپی کریں اور گوگل کھولیں" : "Copy & open Google"}
        </button>

        {/* WhatsApp share */}
        <button
          onClick={handleWhatsApp}
          className="w-full bg-green-500 hover:bg-green-600 active:scale-95 text-white font-semibold text-base py-3 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.136.564 4.133 1.534 5.87L0 24l6.336-1.512A11.934 11.934 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.792 9.792 0 01-5.044-1.396l-.363-.214-3.76.897.933-3.654-.237-.375A9.782 9.782 0 012.182 12C2.182 6.584 6.584 2.182 12 2.182S21.818 6.584 21.818 12 17.416 21.818 12 21.818z" />
          </svg>
          {lang === "ur" ? "واٹس ایپ پر شیئر کریں" : "Share via WhatsApp"}
        </button>

        {/* Skip */}
        <button
          onClick={handleSkip}
          className="w-full text-sm text-gray-400 hover:text-gray-600 py-2 transition-colors"
        >
          {lang === "ur" ? "چھوڑیں — صرف گوگل کھولیں" : "Skip — just open Google"}
        </button>
      </div>
    </div>
  );
}
