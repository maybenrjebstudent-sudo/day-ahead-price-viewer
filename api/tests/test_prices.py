from datetime import date, timedelta
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.prices import fetch_raw, validate

STEP = 900  # 15 minutes


def kinds(result):
    return [i["kind"] for i in result["issues"]]


def test_clean_series_has_no_issues():
    result = validate([0, STEP, 2 * STEP], [50.0, 52.0, 51.0])
    assert result["issues"] == []
    assert result["stats"] == {"count": 3, "min": 50.0, "max": 52.0, "mean": 51.0}


def test_missing_price_is_flagged_and_dropped():
    result = validate([0, STEP, 2 * STEP], [50.0, None, 51.0])
    assert kinds(result) == ["missing"]
    assert len(result["points"]) == 2


def test_duplicate_timestamp_is_flagged():
    result = validate([0, STEP, STEP, 2 * STEP], [50.0, 51.0, 51.0, 52.0])
    assert kinds(result) == ["duplicate"]


def test_gap_counts_missing_intervals():
    result = validate(
        [0, STEP, 2 * STEP, 5 * STEP, 6 * STEP], [50.0, 51.0, 52.0, 53.0, 54.0]
    )
    assert kinds(result) == ["gap"]
    assert "2 interval(s)" in result["issues"][0]["detail"]


def test_outlier_is_flagged_but_negative_prices_are_normal():
    seconds = [i * STEP for i in range(8)]
    result = validate(seconds, [-5.0, -3.0, 0.0, 2.0, 4.0, 1.0, 3.0, 900.0])
    assert kinds(result) == ["outlier"]
    assert "900.0" in result["issues"][0]["detail"]


def test_empty_series():
    result = validate([], [])
    assert result["points"] == [] and result["stats"]["count"] == 0


def test_endpoint_returns_validated_prices():
    raw = {"unix_seconds": [0, STEP], "price": [40.0, None], "unit": "EUR / MWh"}
    with patch("app.prices.fetch_raw", return_value=raw) as fetch:
        response = TestClient(app).get(
            "/api/prices", params={"day": "2026-12-07", "zone": "DE-LU"}
        )
    assert response.status_code == 200
    body = response.json()
    assert body["unit"] == "EUR / MWh" and kinds(body) == ["missing"]
    fetch.assert_called_once_with("DE-LU", date(2026, 12, 7))


def test_endpoint_rejects_bad_zone():
    assert (
        TestClient(app).get("/api/prices", params={"zone": "de; drop"}).status_code
        == 422
    )


def test_endpoint_refuses_days_after_tomorrow():
    later = (date.today() + timedelta(days=2)).isoformat()
    assert TestClient(app).get("/api/prices", params={"day": later}).status_code == 404


def test_published_prices_are_fetched_once():
    response = MagicMock()
    response.json.return_value = {"unix_seconds": [0], "price": [1.0]}
    with patch("app.prices.httpx.get", return_value=response) as get:
        fetch_raw("FR", date(2026, 1, 1))
        fetch_raw("FR", date(2026, 1, 1))
    assert get.call_count == 1


def test_empty_answers_are_not_cached():
    response = MagicMock()
    response.json.return_value = {"unix_seconds": [], "price": []}
    with patch("app.prices.httpx.get", return_value=response) as get:
        fetch_raw("FR", date(2026, 1, 2))
        fetch_raw("FR", date(2026, 1, 2))
    assert get.call_count == 2
