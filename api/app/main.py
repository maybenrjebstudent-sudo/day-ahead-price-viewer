from datetime import date, timedelta
from typing import Annotated

import httpx
from fastapi import FastAPI, HTTPException, Query

from app.prices import day_ahead

app = FastAPI(title="Day-ahead price viewer")


@app.get("/api/prices")
def prices(
    day: Annotated[date, Query(default_factory=date.today)],
    zone: Annotated[str, Query(pattern=r"^[A-Z]{2}(-[A-Z0-9]+)?$")] = "DE-LU",
):
    # Day-ahead prices exist at most for tomorrow.
    if day > date.today() + timedelta(days=1):
        raise HTTPException(
            status_code=404, detail="No prices published for this day yet"
        )
    try:
        return day_ahead(zone, day)
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502, detail=f"Price source unavailable: {error}"
        ) from error
