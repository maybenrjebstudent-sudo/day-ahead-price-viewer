"""Fetch day-ahead electricity prices and check their quality."""

from dataclasses import asdict, dataclass
from datetime import UTC, date, datetime
from itertools import pairwise
from statistics import median

import httpx

SOURCE_URL = "https://api.energy-charts.info/price"
OUTLIER_SCORE = 6.0  # robust z-score above which a price is flagged


@dataclass
class Issue:
    time: str
    kind: str  # missing | duplicate | gap | outlier
    detail: str


_cache: dict[tuple[str, date], dict] = {}


def fetch_raw(zone: str, day: date) -> dict:
    """Raw Energy-Charts response for one bidding zone and one day."""
    if (zone, day) in _cache:
        return _cache[(zone, day)]
    params = {"bzn": zone, "start": day.isoformat(), "end": day.isoformat()}
    response = httpx.get(SOURCE_URL, params=params, timeout=15)
    response.raise_for_status()
    data = response.json()
    # Published prices never change, and the source rate-limits: keep them.
    if data.get("price"):
        _cache[(zone, day)] = data
    return data


def _iso(seconds: int) -> str:
    return datetime.fromtimestamp(seconds, tz=UTC).isoformat()


def validate(seconds: list[int], prices: list[float | None]) -> dict:
    """Clean points, the issues found, and summary stats."""
    issues: list[Issue] = []
    points: list[dict] = []
    seen: set[int] = set()

    step = int(median(b - a for a, b in pairwise(seconds))) if len(seconds) > 1 else 0

    for i, (t, price) in enumerate(zip(seconds, prices)):
        if t in seen:
            issues.append(Issue(_iso(t), "duplicate", "timestamp appears twice"))
            continue
        seen.add(t)
        if i > 0 and step and t - seconds[i - 1] > step:
            missed = (t - seconds[i - 1]) // step - 1
            issues.append(
                Issue(_iso(t), "gap", f"{missed} interval(s) missing before this point")
            )
        if price is None:
            issues.append(Issue(_iso(t), "missing", "no price"))
            continue
        points.append({"time": _iso(t), "price": price})

    values = [p["price"] for p in points]
    if len(values) >= 3:
        mid = median(values)
        mad = median(abs(v - mid) for v in values) or 1.0
        for p in points:
            score = 0.6745 * abs(p["price"] - mid) / mad
            if score > OUTLIER_SCORE:
                issues.append(
                    Issue(
                        p["time"],
                        "outlier",
                        f"{p['price']} is far from the median {mid:.2f}",
                    )
                )

    stats = (
        {
            "count": len(values),
            "min": min(values),
            "max": max(values),
            "mean": round(sum(values) / len(values), 2),
        }
        if values
        else {"count": 0, "min": None, "max": None, "mean": None}
    )
    return {"points": points, "issues": [asdict(i) for i in issues], "stats": stats}


def day_ahead(zone: str, day: date) -> dict:
    raw = fetch_raw(zone, day)
    result = validate(raw.get("unix_seconds", []), raw.get("price", []))
    return {
        "zone": zone,
        "date": day.isoformat(),
        "unit": raw.get("unit", "EUR / MWh"),
        **result,
    }
