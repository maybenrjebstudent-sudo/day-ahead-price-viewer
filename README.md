# Day-ahead price viewer

Shows day-ahead electricity prices for Germany, France, the Netherlands, Belgium or Austria on a chosen day, and checks the data quality.

- **API** (`api/`, Python 3.13+, FastAPI): fetches prices from [Energy-Charts](https://www.energy-charts.info), flags missing prices, duplicate timestamps, gaps and outliers, and returns clean points with summary stats.
- **Web** (`web/`, TypeScript, React, Vite): zone and date pickers, the price curve as an SVG chart with axes and hover values (times in Central European Time), and a table of the data-quality issues.
- **Docker**: one image per service, served together by `docker compose`; nginx serves the page and forwards `/api` to the API.
- **CI** (GitHub Actions): lint, format check and tests for the API; lint, tests and build for the web app; Docker image build.

![Screenshot](docs/screenshot.jpg)

## Run it

With Docker, on http://localhost:8080:

```bash
docker compose up --build      # port taken? WEB_PORT=8090 docker compose up --build
```

Without Docker:

```bash
# API on http://127.0.0.1:8000
cd api
python -m venv .venv
.venv/Scripts/activate        # Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload

# Web on http://localhost:5173 (in a second terminal)
cd web
pnpm install
pnpm dev                       # API elsewhere? API_URL=http://127.0.0.1:8010 pnpm dev
```

## Test it

```bash
cd api && pytest && ruff check . && ruff format --check .
cd web && pnpm lint && pnpm test && pnpm build
```

## API

`GET /api/prices?day=2026-12-09&zone=DE-LU`

```json
{
  "zone": "DE-LU",
  "date": "2026-12-09",
  "unit": "EUR / MWh",
  "points": [{ "time": "2026-12-08T23:00:00+00:00", "price": 182.4 }],
  "issues": [{ "time": "...", "kind": "gap", "detail": "2 interval(s) missing before this point" }],
  "stats": { "count": 96, "min": 159.48, "max": 233.2, "mean": 195.83 }
}
```

| Status | When |
| --- | --- |
| 404 | The day is after tomorrow: day-ahead prices are not published yet |
| 422 | Invalid `day` or `zone` |
| 502 | Energy-Charts is down or rate-limits the request |

## Data-quality rules

| Kind | Rule |
| --- | --- |
| missing | The source has a timestamp but no price |
| duplicate | The same timestamp appears twice; the second one is dropped |
| gap | The time to the previous point is longer than the usual step (15 min) |
| outlier | Robust z-score above 6 (median and median absolute deviation); negative prices are normal and not flagged on their own |

Published days are cached in memory, because prices never change once published and the source rate-limits.

## Next steps

- A deployed demo
- A week or month view, with daily averages

Data: Bundesnetzagentur | SMARD.de via Energy-Charts, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
