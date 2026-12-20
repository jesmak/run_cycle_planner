"""Reads price lists from a sensor's attributes."""

from collections.abc import Mapping
from datetime import UTC, datetime, timedelta
from itertools import pairwise
from typing import Any

SLOT = timedelta(minutes=15)
_HOUR = timedelta(hours=1)
# Pairs of list attributes (today, tomorrow) with the keys of a row's start and price.
_FORMATS = (("prices_today", "prices_tomorrow", "time", "price"), ("raw_today", "raw_tomorrow", "start", "value"))


def read_prices(attributes: Mapping[str, Any]) -> dict[datetime, float]:
    """Return the price of every known quarter by its start in UTC, longer price periods split into quarters."""
    for today, tomorrow, time_key, price_key in _FORMATS:
        if not isinstance(attributes.get(today), list):
            continue
        rows: dict[datetime, float | None] = {}
        for row in attributes[today] + (attributes.get(tomorrow) or []):
            start = row[time_key]
            if isinstance(start, str):
                start = datetime.fromisoformat(start)
            if not isinstance(start, datetime):
                raise TypeError(f"a row's start is {type(start).__name__}, not a time")
            price = row[price_key]
            rows[start.astimezone(UTC)] = None if price is None else float(price)
        return _quarters(rows)
    return {}


def _quarters(rows: dict[datetime, float | None]) -> dict[datetime, float]:
    starts = sorted(rows)
    # A gap in the list is never filled: no period is longer than the shortest one in it.
    length = min((b - a for a, b in pairwise(starts)), default=_HOUR)
    length = min(length, _HOUR)
    return {start + SLOT * n: price for start in starts if (price := rows[start]) is not None for n in range(length // SLOT)}


def floor_slot(moment: datetime) -> datetime:
    """Return the start of the quarter a moment is in."""
    return moment.replace(minute=moment.minute // 15 * 15, second=0, microsecond=0)
