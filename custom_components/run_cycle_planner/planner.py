"""What a program draws, what a run of it costs, and when starting it is cheapest."""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, time, timedelta
from enum import StrEnum
from math import ceil

from .prices import SLOT, floor_slot
from .runs import MINUTE

# Starts are tried this often. A program that heats later than at its start is cheapest between the price's quarters.
STEP = timedelta(minutes=5)
# How far a run may be from a program's average to be one of it: in length, in energy, and in when the energy is used.
_LENGTH_OFF, _ENERGY_OFF, _CURVE_OFF = 0.1, 0.15, 0.25


class Problem(StrEnum):
    """Why there is no cheapest start."""

    NO_PROGRAM = "no_program"
    NO_PRICES = "no_prices"
    TOO_SHORT = "too_short"


@dataclass(frozen=True)
class Plan:
    """The cheapest start in a range, or why there is none. The costs are in the prices' unit."""

    start: datetime | None = None
    cost: float | None = None
    problem: Problem | None = None


def average_curve(curves: Sequence[Sequence[float]]) -> list[float]:
    """Return the average of runs, each first stretched to their average length with its energy kept."""
    length = round(sum(len(curve) for curve in curves) / len(curves))
    total = [0.0] * length
    for curve in curves:
        for index, energy in enumerate(stretched(curve, length)):
            total[index] += energy / len(curves)
    return total


def stretched(curve: Sequence[float], length: int) -> list[float]:
    """Return a curve over another number of minutes."""
    result = [0.0] * length
    scale = length / len(curve)
    for index, energy in enumerate(curve):
        begin, end = index * scale, (index + 1) * scale
        at = int(begin)
        while at < length and at < end:
            result[at] += energy * (min(end, at + 1) - max(begin, at)) / scale
            at += 1
    return result


def recognize(curve: Sequence[float], programs: Mapping[str, Sequence[float]]) -> str | None:
    """Return the program whose average a run is like, or None if it is like none of them or several."""
    alike = [program for program, average in programs.items() if _alike(curve, average)]
    return alike[0] if len(alike) == 1 else None


def _alike(curve: Sequence[float], average: Sequence[float]) -> bool:
    energy, usual = sum(curve), sum(average)
    if abs(len(curve) - len(average)) > _LENGTH_OFF * len(average) or abs(energy - usual) > _ENERGY_OFF * usual:
        return False
    off = sum(abs(one - other) for one, other in zip(stretched(curve, len(average)), average, strict=True))
    return off <= _CURVE_OFF * (energy + usual)


def curve_cost(curve: Sequence[float], start: datetime, prices: Mapping[datetime, float]) -> float | None:
    """Return what a run costs, or None if any of its time has no price."""
    total, index, slot = 0.0, 0, floor_slot(start)
    while index < len(curve):
        if (price := prices.get(slot)) is None:
            return None
        slot += SLOT
        # A minute belongs to the quarter it starts in.
        following = ceil((slot - start) / MINUTE)
        total += sum(curve[index:following]) / 1000 * price
        index = following
    return total


def known_until(prices: Iterable[datetime], now: datetime) -> datetime:
    """Return the end of the prices known without a gap from now on."""
    known, slot = set(prices), floor_slot(now)
    while slot in known:
        slot += SLOT
    return max(slot, now)


def daily_ranges(now: datetime, start: time, end: time) -> list[tuple[datetime, datetime]]:
    """Return a daily range's next three days, the first one the range under way if there is one. `now` is in local time."""
    ranges = []
    for days in range(-1, 4):
        day = now.date() + timedelta(days=days)
        ends = datetime.combine(day + timedelta(days=end <= start), end, now.tzinfo)
        if ends > now:
            ranges.append((datetime.combine(day, start, now.tzinfo), ends))
    return ranges[:3]


def cheapest_start(
    curve: Sequence[float],
    prices: Mapping[datetime, float],
    now: datetime,
    earliest: datetime | None = None,
    latest: datetime | None = None,
) -> Plan:
    """Return the cheapest start at the range's beginning or on a full five minutes, whose whole run fits in the range."""
    length = len(curve) * MINUTE
    known = known_until(prices, now)
    begins, ends = max(earliest or now, now), latest or known
    if ends - begins < length and latest:
        return Plan(problem=Problem.TOO_SHORT)
    best = Plan(problem=Problem.NO_PRICES)
    start = begins
    while start + length <= min(ends, known):
        cost = curve_cost(curve, start, prices)
        if cost is not None and (best.cost is None or cost < best.cost - 1e-9):
            best = Plan(start, cost)
        start = start.replace(minute=start.minute // 5 * 5, second=0, microsecond=0) + STEP
    return best
