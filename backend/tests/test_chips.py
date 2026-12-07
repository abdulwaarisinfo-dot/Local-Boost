"""
Test: every CATEGORY_KEY has an explicit entry in _CATEGORY_CHIPS.
Fails fast if a new key is added to categories.py without a chip-set mapping.
"""

import pytest
from app.categories import CATEGORY_KEYS
from app.chips import _CATEGORY_CHIPS, chips_for_category


def test_all_category_keys_have_explicit_mapping():
    missing = [k for k in CATEGORY_KEYS if k not in _CATEGORY_CHIPS]
    assert not missing, (
        f"These category keys have no chip-set mapping in _CATEGORY_CHIPS: {missing}. "
        "Add an entry to _CATEGORY_CHIPS in backend/app/chips.py."
    )


@pytest.mark.parametrize("key", CATEGORY_KEYS)
def test_chips_for_category_returns_nonempty_list(key: str):
    chips = chips_for_category(key)
    assert isinstance(chips, list) and len(chips) > 0, (
        f"chips_for_category('{key}') returned an empty or non-list result"
    )


def test_legacy_free_text_still_works():
    """Legacy businesses with free-text categories still get chips via keyword fallback."""
    assert len(chips_for_category("Italian Restaurant")) > 0
    assert len(chips_for_category("Hair & Beauty Salon")) > 0
    assert len(chips_for_category("General Medical Clinic")) > 0
    assert len(chips_for_category("Electronics Store")) > 0
    assert len(chips_for_category("Unknown niche business")) > 0
