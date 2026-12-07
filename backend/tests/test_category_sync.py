"""
Sync test: fails when frontend/lib/serviceSuggestions.ts SUGGESTIONS keys
differ from backend/app/categories.py CATEGORY_KEYS.

Parses the TypeScript source with a simple regex — no TS toolchain needed.
"""

import pathlib
import re

from app.categories import CATEGORY_KEYS


def _frontend_suggestion_keys() -> list[str]:
    """Extract top-level keys from the SUGGESTIONS object in serviceSuggestions.ts."""
    ts_path = (
        pathlib.Path(__file__).parent.parent.parent
        / "frontend"
        / "lib"
        / "serviceSuggestions.ts"
    )
    src = ts_path.read_text()
    # Find the SUGGESTIONS block: everything between the first '{' after
    # 'SUGGESTIONS' and the matching closing '};'
    block_match = re.search(r"SUGGESTIONS[^{]*\{(.*?)\n\};", src, re.DOTALL)
    assert block_match, "Could not locate SUGGESTIONS object in serviceSuggestions.ts"
    block = block_match.group(1)
    # Each key looks like:   restaurant: [
    keys = re.findall(r"^\s{2}(\w+):", block, re.MULTILINE)
    return keys


def test_frontend_service_suggestion_keys_match_backend_category_keys():
    """
    Fails when SUGGESTIONS keys in serviceSuggestions.ts diverge from
    CATEGORY_KEYS in app/categories.py.
    """
    frontend_keys = sorted(_frontend_suggestion_keys())
    backend_keys = sorted(CATEGORY_KEYS)

    missing_from_frontend = sorted(set(backend_keys) - set(frontend_keys))
    extra_in_frontend = sorted(set(frontend_keys) - set(backend_keys))

    assert frontend_keys == backend_keys, (
        f"Category key mismatch.\n"
        f"  Missing from serviceSuggestions.ts: {missing_from_frontend}\n"
        f"  Extra in serviceSuggestions.ts:     {extra_in_frontend}"
    )
