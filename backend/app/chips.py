"""
Chip sets and sentence starters for the public review-helper page.
Each chip has a stable `id`, an English label, and an Urdu label.
"""

from typing import TypedDict


class Chip(TypedDict):
    id: str
    en: str
    ur: str


class SentenceStarter(TypedDict):
    en: str
    ur: str


# ── Sentence starters (same for all categories) ─────────────────────────────

SENTENCE_STARTERS: list[SentenceStarter] = [
    {"en": "My favourite thing was…", "ur": "مجھے سب سے اچھا لگا…"},
    {"en": "I would recommend this place to…", "ur": "میں یہ جگہ سفارش کروں گا…"},
    {"en": "Something that stood out was…", "ur": "جو چیز نمایاں تھی وہ تھی…"},
]


# ── Per-category chip sets ───────────────────────────────────────────────────

_CHIPS_CAFE: list[Chip] = [
    {"id": "great_food",      "en": "Great food",       "ur": "بہترین کھانا"},
    {"id": "good_coffee",     "en": "Good coffee",      "ur": "اچھی کافی"},
    {"id": "friendly_staff",  "en": "Friendly staff",   "ur": "دوستانہ عملہ"},
    {"id": "clean_place",     "en": "Clean place",      "ur": "صاف جگہ"},
    {"id": "fast_service",    "en": "Fast service",     "ur": "تیز سروس"},
    {"id": "nice_atmosphere", "en": "Nice atmosphere",  "ur": "اچھا ماحول"},
    {"id": "good_value",      "en": "Good value",       "ur": "اچھی قیمت"},
    {"id": "would_return",    "en": "Would come back",  "ur": "دوبارہ آؤں گا"},
]

_CHIPS_CLINIC: list[Chip] = [
    {"id": "professional",    "en": "Professional",     "ur": "پیشہ ورانہ"},
    {"id": "caring_staff",    "en": "Caring staff",     "ur": "فکرمند عملہ"},
    {"id": "clean_clinic",    "en": "Clean clinic",     "ur": "صاف کلینک"},
    {"id": "short_wait",      "en": "Short wait",       "ur": "کم انتظار"},
    {"id": "clear_advice",    "en": "Clear advice",     "ur": "واضح مشورہ"},
    {"id": "easy_booking",    "en": "Easy to book",     "ur": "آسان بکنگ"},
    {"id": "felt_heard",      "en": "Felt heard",       "ur": "بات سنی گئی"},
    {"id": "would_return",    "en": "Would return",     "ur": "دوبارہ آؤں گا"},
]

_CHIPS_SALON: list[Chip] = [
    {"id": "great_cut",       "en": "Great haircut",    "ur": "بہترین بال کٹائی"},
    {"id": "friendly_stylist","en": "Friendly stylist", "ur": "دوستانہ سٹائلسٹ"},
    {"id": "good_price",      "en": "Good price",       "ur": "مناسب قیمت"},
    {"id": "clean_salon",     "en": "Clean salon",      "ur": "صاف سیلون"},
    {"id": "on_time",         "en": "On time",          "ur": "وقت پر"},
    {"id": "listened_to_me",  "en": "Listened to me",   "ur": "میری بات سنی"},
    {"id": "relaxing",        "en": "Relaxing visit",   "ur": "سکون بخش دورہ"},
    {"id": "would_recommend", "en": "Would recommend",  "ur": "سفارش کروں گا"},
]

_CHIPS_SHOP: list[Chip] = [
    {"id": "good_prices",     "en": "Good prices",      "ur": "اچھی قیمتیں"},
    {"id": "helpful_staff",   "en": "Helpful staff",    "ur": "مددگار عملہ"},
    {"id": "wide_selection",  "en": "Wide selection",   "ur": "وسیع انتخاب"},
    {"id": "quick_service",   "en": "Quick service",    "ur": "تیز سروس"},
    {"id": "easy_to_find",    "en": "Easy to find",     "ur": "آسانی سے ملا"},
    {"id": "quality_products","en": "Quality products", "ur": "معیاری مصنوعات"},
    {"id": "clean_shop",      "en": "Clean shop",       "ur": "صاف دکان"},
    {"id": "would_return",    "en": "Would come back",  "ur": "دوبارہ آؤں گا"},
]

_CHIPS_OTHER: list[Chip] = [
    {"id": "friendly_staff",  "en": "Friendly staff",   "ur": "دوستانہ عملہ"},
    {"id": "good_service",    "en": "Good service",     "ur": "اچھی سروس"},
    {"id": "clean_place",     "en": "Clean place",      "ur": "صاف جگہ"},
    {"id": "good_value",      "en": "Good value",       "ur": "اچھی قیمت"},
    {"id": "quick_response",  "en": "Quick response",   "ur": "فوری جواب"},
    {"id": "knowledgeable",   "en": "Knowledgeable",    "ur": "ماہر"},
    {"id": "would_recommend", "en": "Would recommend",  "ur": "سفارش کروں گا"},
    {"id": "would_return",    "en": "Would return",     "ur": "دوبارہ آؤں گا"},
]

_CHIPS_GYM: list[Chip] = [
    {"id": "good_equipment",  "en": "Good equipment",   "ur": "اچھا سامان"},
    {"id": "clean_gym",       "en": "Clean gym",        "ur": "صاف جم"},
    {"id": "helpful_trainers","en": "Helpful trainers", "ur": "مددگار ٹرینر"},
    {"id": "not_crowded",     "en": "Not crowded",      "ur": "بھیڑ نہیں"},
    {"id": "good_classes",    "en": "Good classes",     "ur": "اچھی کلاسیں"},
    {"id": "affordable",      "en": "Affordable",       "ur": "سستا"},
    {"id": "motivating",      "en": "Motivating vibe",  "ur": "حوصلہ افزاء"},
    {"id": "would_recommend", "en": "Would recommend",  "ur": "سفارش کروں گا"},
]

_CHIPS_HOTEL: list[Chip] = [
    {"id": "comfortable_room","en": "Comfortable room", "ur": "آرام دہ کمرہ"},
    {"id": "clean_hotel",     "en": "Clean hotel",      "ur": "صاف ہوٹل"},
    {"id": "friendly_staff",  "en": "Friendly staff",   "ur": "دوستانہ عملہ"},
    {"id": "good_breakfast",  "en": "Good breakfast",   "ur": "اچھا ناشتہ"},
    {"id": "great_location",  "en": "Great location",   "ur": "بہترین مقام"},
    {"id": "smooth_checkin",  "en": "Smooth check-in",  "ur": "آسان چیک ان"},
    {"id": "good_value",      "en": "Good value",       "ur": "اچھی قیمت"},
    {"id": "would_return",    "en": "Would stay again", "ur": "دوبارہ ٹھہروں گا"},
]

_CHIPS_SCHOOL: list[Chip] = [
    {"id": "good_teaching",   "en": "Good teaching",    "ur": "اچھی تعلیم"},
    {"id": "caring_teachers", "en": "Caring teachers",  "ur": "فکرمند اساتذہ"},
    {"id": "clean_facilities","en": "Clean facilities", "ur": "صاف سہولیات"},
    {"id": "good_results",    "en": "Good results",     "ur": "اچھے نتائج"},
    {"id": "safe_environment","en": "Safe environment", "ur": "محفوظ ماحول"},
    {"id": "regular_updates", "en": "Regular updates",  "ur": "باقاعدہ اپ ڈیٹ"},
    {"id": "affordable_fees", "en": "Affordable fees",  "ur": "مناسب فیس"},
    {"id": "would_recommend", "en": "Would recommend",  "ur": "سفارش کروں گا"},
]

_CHIPS_REAL_ESTATE: list[Chip] = [
    {"id": "professional",    "en": "Professional",     "ur": "پیشہ ورانہ"},
    {"id": "responsive",      "en": "Responsive",       "ur": "فوری جواب دہ"},
    {"id": "local_knowledge", "en": "Local knowledge",  "ur": "مقامی معلومات"},
    {"id": "honest_advice",   "en": "Honest advice",    "ur": "ایمانداری سے مشورہ"},
    {"id": "smooth_process",  "en": "Smooth process",   "ur": "آسان عمل"},
    {"id": "good_value",      "en": "Good value",       "ur": "اچھی قیمت"},
    {"id": "transparent",     "en": "Transparent",      "ur": "شفاف"},
    {"id": "would_recommend", "en": "Would recommend",  "ur": "سفارش کروں گا"},
]

_CHIPS_AUTO: list[Chip] = [
    {"id": "quality_repair",  "en": "Quality repair",   "ur": "معیاری مرمت"},
    {"id": "honest_pricing",  "en": "Honest pricing",   "ur": "ایمانداری سے قیمت"},
    {"id": "quick_service",   "en": "Quick service",    "ur": "تیز سروس"},
    {"id": "skilled_mechanic","en": "Skilled mechanic", "ur": "ماہر مکینک"},
    {"id": "clean_workshop",  "en": "Clean workshop",   "ur": "صاف ورکشاپ"},
    {"id": "clear_diagnosis", "en": "Clear diagnosis",  "ur": "واضح تشخیص"},
    {"id": "good_value",      "en": "Good value",       "ur": "اچھی قیمت"},
    {"id": "would_return",    "en": "Would come back",  "ur": "دوبارہ آؤں گا"},
]


# ── Explicit key → chip-set dispatch (covers all M2.6 CATEGORY_KEYS) ─────────

_CATEGORY_CHIPS: dict[str, list[Chip]] = {
    "restaurant":       _CHIPS_CAFE,
    "cafe":             _CHIPS_CAFE,
    "bakery":           _CHIPS_CAFE,
    "salon_barber":     _CHIPS_SALON,
    "clinic_doctor":    _CHIPS_CLINIC,
    "dental":           _CHIPS_CLINIC,
    "pharmacy":         _CHIPS_CLINIC,
    "gym":              _CHIPS_GYM,
    "clothing":         _CHIPS_SHOP,
    "grocery":          _CHIPS_SHOP,
    "mobile_electronics": _CHIPS_SHOP,
    "auto_workshop":    _CHIPS_AUTO,
    "hotel":            _CHIPS_HOTEL,
    "school":           _CHIPS_SCHOOL,
    "real_estate":      _CHIPS_REAL_ESTATE,
    "other":            _CHIPS_OTHER,
}

_CAFE_KEYWORDS    = {"cafe", "coffee", "restaurant", "food", "dining", "eat", "bistro", "bakery", "bar"}
_CLINIC_KEYWORDS  = {"clinic", "doctor", "health", "medical", "dental", "dentist", "hospital", "pharmacy", "physio"}
_SALON_KEYWORDS   = {"salon", "hair", "beauty", "spa", "barber", "nail", "aesthetics", "grooming"}
_SHOP_KEYWORDS    = {"shop", "store", "retail", "boutique", "market", "supermarket", "grocery"}


def chips_for_category(category: str) -> list[Chip]:
    # Explicit key lookup — covers all M2.6 CATEGORY_KEYS deterministically
    if category in _CATEGORY_CHIPS:
        return _CATEGORY_CHIPS[category]
    # Legacy free-text fallback for businesses created before M2.6
    words = set(category.lower().replace("-", " ").replace("_", " ").split())
    if words & _CAFE_KEYWORDS:
        return _CHIPS_CAFE
    if words & _CLINIC_KEYWORDS:
        return _CHIPS_CLINIC
    if words & _SALON_KEYWORDS:
        return _CHIPS_SALON
    if words & _SHOP_KEYWORDS:
        return _CHIPS_SHOP
    return _CHIPS_OTHER
