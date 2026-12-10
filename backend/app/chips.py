"""
Chip sets and sentence starters for the public review-helper page.
Each chip has a stable `id` and an English label.
"""

from typing import TypedDict


class Chip(TypedDict):
    id: str
    en: str


class SentenceStarter(TypedDict):
    en: str


# ── Sentence starters (same for all categories) ─────────────────────────────

SENTENCE_STARTERS: list[SentenceStarter] = [
    {"en": "My favourite thing was…"},
    {"en": "I would recommend this place to…"},
    {"en": "Something that stood out was…"},
]


# ── Per-category chip sets ───────────────────────────────────────────────────

_CHIPS_CAFE: list[Chip] = [
    {"id": "great_food",      "en": "Great food"},
    {"id": "good_coffee",     "en": "Good coffee"},
    {"id": "friendly_staff",  "en": "Friendly staff"},
    {"id": "clean_place",     "en": "Clean place"},
    {"id": "fast_service",    "en": "Fast service"},
    {"id": "nice_atmosphere", "en": "Nice atmosphere"},
    {"id": "good_value",      "en": "Good value"},
    {"id": "would_return",    "en": "Would come back"},
]

_CHIPS_CLINIC: list[Chip] = [
    {"id": "professional",    "en": "Professional"},
    {"id": "caring_staff",    "en": "Caring staff"},
    {"id": "clean_clinic",    "en": "Clean clinic"},
    {"id": "short_wait",      "en": "Short wait"},
    {"id": "clear_advice",    "en": "Clear advice"},
    {"id": "easy_booking",    "en": "Easy to book"},
    {"id": "felt_heard",      "en": "Felt heard"},
    {"id": "would_return",    "en": "Would return"},
]

_CHIPS_SALON: list[Chip] = [
    {"id": "great_cut",       "en": "Great haircut"},
    {"id": "friendly_stylist","en": "Friendly stylist"},
    {"id": "good_price",      "en": "Good price"},
    {"id": "clean_salon",     "en": "Clean salon"},
    {"id": "on_time",         "en": "On time"},
    {"id": "listened_to_me",  "en": "Listened to me"},
    {"id": "relaxing",        "en": "Relaxing visit"},
    {"id": "would_recommend", "en": "Would recommend"},
]

_CHIPS_SHOP: list[Chip] = [
    {"id": "good_prices",     "en": "Good prices"},
    {"id": "helpful_staff",   "en": "Helpful staff"},
    {"id": "wide_selection",  "en": "Wide selection"},
    {"id": "quick_service",   "en": "Quick service"},
    {"id": "easy_to_find",    "en": "Easy to find"},
    {"id": "quality_products","en": "Quality products"},
    {"id": "clean_shop",      "en": "Clean shop"},
    {"id": "would_return",    "en": "Would come back"},
]

_CHIPS_OTHER: list[Chip] = [
    {"id": "friendly_staff",  "en": "Friendly staff"},
    {"id": "good_service",    "en": "Good service"},
    {"id": "clean_place",     "en": "Clean place"},
    {"id": "good_value",      "en": "Good value"},
    {"id": "quick_response",  "en": "Quick response"},
    {"id": "knowledgeable",   "en": "Knowledgeable"},
    {"id": "would_recommend", "en": "Would recommend"},
    {"id": "would_return",    "en": "Would return"},
]

_CHIPS_GYM: list[Chip] = [
    {"id": "good_equipment",  "en": "Good equipment"},
    {"id": "clean_gym",       "en": "Clean gym"},
    {"id": "helpful_trainers","en": "Helpful trainers"},
    {"id": "not_crowded",     "en": "Not crowded"},
    {"id": "good_classes",    "en": "Good classes"},
    {"id": "affordable",      "en": "Affordable"},
    {"id": "motivating",      "en": "Motivating vibe"},
    {"id": "would_recommend", "en": "Would recommend"},
]

_CHIPS_HOTEL: list[Chip] = [
    {"id": "comfortable_room","en": "Comfortable room"},
    {"id": "clean_hotel",     "en": "Clean hotel"},
    {"id": "friendly_staff",  "en": "Friendly staff"},
    {"id": "good_breakfast",  "en": "Good breakfast"},
    {"id": "great_location",  "en": "Great location"},
    {"id": "smooth_checkin",  "en": "Smooth check-in"},
    {"id": "good_value",      "en": "Good value"},
    {"id": "would_return",    "en": "Would stay again"},
]

_CHIPS_SCHOOL: list[Chip] = [
    {"id": "good_teaching",   "en": "Good teaching"},
    {"id": "caring_teachers", "en": "Caring teachers"},
    {"id": "clean_facilities","en": "Clean facilities"},
    {"id": "good_results",    "en": "Good results"},
    {"id": "safe_environment","en": "Safe environment"},
    {"id": "regular_updates", "en": "Regular updates"},
    {"id": "affordable_fees", "en": "Affordable fees"},
    {"id": "would_recommend", "en": "Would recommend"},
]

_CHIPS_REAL_ESTATE: list[Chip] = [
    {"id": "professional",    "en": "Professional"},
    {"id": "responsive",      "en": "Responsive"},
    {"id": "local_knowledge", "en": "Local knowledge"},
    {"id": "honest_advice",   "en": "Honest advice"},
    {"id": "smooth_process",  "en": "Smooth process"},
    {"id": "good_value",      "en": "Good value"},
    {"id": "transparent",     "en": "Transparent"},
    {"id": "would_recommend", "en": "Would recommend"},
]

_CHIPS_AUTO: list[Chip] = [
    {"id": "quality_repair",  "en": "Quality repair"},
    {"id": "honest_pricing",  "en": "Honest pricing"},
    {"id": "quick_service",   "en": "Quick service"},
    {"id": "skilled_mechanic","en": "Skilled mechanic"},
    {"id": "clean_workshop",  "en": "Clean workshop"},
    {"id": "clear_diagnosis", "en": "Clear diagnosis"},
    {"id": "good_value",      "en": "Good value"},
    {"id": "would_return",    "en": "Would come back"},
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
