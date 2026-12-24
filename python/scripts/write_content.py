"""Writes src/content/attract.json, the self-solving board the product page plays, in each language.

Run it from the repository root (npm run content) after a change to the coach's words. The
Python tests fail while the saved file is out of date.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python" / "src"))

from ringwise.content import attract_tours  # noqa: E402

TARGET = ROOT / "src" / "content" / "attract.json"


def main() -> int:
    """Writes the file and says where."""
    TARGET.write_text(
        json.dumps(attract_tours(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"Wrote {TARGET.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
