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

_CAFE_KEYWORDS  = {"cafe", "coffee", "restaurant", "food", "dining", "eat", "bistro", "bakery", "bar"}
_CLINIC_KEYWORDS = {"clinic", "doctor", "health", "medical", "dental", "dentist", "hospital", "pharmacy", "physio"}
_SALON_KEYWORDS  = {"salon", "hair", "beauty", "spa", "barber", "nail", "aesthetics", "grooming"}
_SHOP_KEYWORDS   = {"shop", "store", "retail", "boutique", "market", "supermarket", "grocery"}


def chips_for_category(category: str) -> list[Chip]:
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
