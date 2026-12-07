"""
Canonical category key list, mirroring frontend/lib/categories.ts.
Add or remove a key here and the sync test in test_category_sync.py will
catch any divergence with the frontend.
"""

CATEGORY_KEYS: list[str] = [
    "restaurant",
    "cafe",
    "bakery",
    "salon_barber",
    "clinic_doctor",
    "dental",
    "pharmacy",
    "gym",
    "clothing",
    "grocery",
    "mobile_electronics",
    "auto_workshop",
    "hotel",
    "school",
    "real_estate",
    "other",
]
