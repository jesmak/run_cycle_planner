"""The programs' curves and the cheapest start."""

from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.run_cycle_planner.planner import (
    Plan,
    Problem,
    average_curve,
    cheapest_start,
    curve_cost,
    daily_ranges,
    guess,
    recognize,
    stretched,
)
from custom_components.run_cycle_planner.prices import SLOT, read_prices

NOW = datetime(2026, 1, 10, 12, 5, tzinfo=UTC)
FIRST = datetime(2026, 1, 10, 12, tzinfo=UTC)
HOUR = [1000 / 60] * 60


def prices(*values: float) -> dict[datetime, float]:
    return {FIRST + index * SLOT: value for index, value in enumerate(values)}


def test_stretching_keeps_the_energy() -> None:
    assert stretched([10, 20], 4) == [5, 5, 10, 10]
    assert stretched([6, 6, 6], 2) == pytest.approx([9, 9])
    assert sum(stretched([3, 1, 4, 1, 5], 7)) == pytest.approx(14)


def test_the_average_has_the_average_length() -> None:
    assert average_curve([[10, 10], [5, 5, 5, 5]]) == pytest.approx([20 / 6 + 10 / 3] * 3)


@pytest.mark.parametrize(
    ("curve", "program"),
    [
        pytest.param([0.5] * 2 + [30.0] * 20 + [1.0] * 40, "hot", id="heats two minutes later"),
        pytest.param([30.0] * 20 + [1.0] * 47, None, id="longer"),
        pytest.param([36.0] * 20 + [1.0] * 40, None, id="more energy"),
        pytest.param([1.0] * 40 + [30.0] * 20, None, id="heats at the end"),
    ],
)
def test_a_run_is_recognized_by_its_length_energy_and_curve(curve: list[float], program: str | None) -> None:
    hot = [30.0] * 20 + [1.0] * 40
    assert recognize(curve, {"hot": hot, "cold": [2.0] * 60}) == program
    assert recognize(curve, {"hot": hot, "same": hot}) is None


def test_a_run_under_way_is_guessed_once_nothing_else_is_like_it() -> None:
    long, short, cold = [20.0] * 40 + [5.0] * 60, [20.0] * 40, [2.0] * 60
    run = [20.5] * 40 + [5.0] * 70
    assert guess([], {"long": long}, []) is None
    assert guess(run[:3], {"long": long, "cold": cold}, []) == "long"
    assert guess(run[:3], {"cold": cold}, []) is None
    # Two that begin alike are told apart only after the shorter one, whether it has a name or not.
    for programs, unnamed in (({"long": long, "short": short}, []), ({"long": long}, [short])):
        assert guess(run[:30], programs, unnamed) is None
        assert guess(run[:70], programs, unnamed) == "long"
    # An unnamed run of the same program doesn't count against it.
    assert guess(run[:30], {"long": long}, [long]) == "long"
    assert guess(run[:100], {"long": long}, []) == "long"
    assert guess([*run, 5.0], {"long": long}, []) is None


def test_a_guess_is_dropped_once_the_run_draws_clearly_more() -> None:
    usual = [20.0] * 100
    run = [20.0] * 40 + [28.0] * 60
    assert guess(run[:50], {"usual": usual}, []) == "usual"
    assert guess(run[:70], {"usual": usual}, []) is None


def test_a_cost_needs_every_price() -> None:
    assert curve_cost(HOUR, FIRST, prices(10, 10, 20, 20)) == pytest.approx(15)
    assert curve_cost(HOUR, FIRST, prices(10, 10, 20)) is None


def test_the_load_at_the_start_decides() -> None:
    """A program that heats first and then coasts starts in the cheap quarter, although the rest is dear."""
    curve = [50.0] * 15 + [1.0] * 45
    plan = cheapest_start(curve, prices(10, 10, 10, 2, 30, 30, 30, 9, 9, 9, 9), NOW)
    assert plan.start == FIRST + 3 * SLOT


def test_a_load_in_the_middle_is_put_in_the_cheap_quarter() -> None:
    """The heating is at 20 to 35 minutes, so the cheapest start is between the quarters."""
    curve = [1.0] * 20 + [50.0] * 15 + [1.0] * 25
    plan = cheapest_start(curve, prices(*[20] * 6, 2, *[20] * 6), NOW)
    assert plan.start == FIRST + 6 * SLOT - timedelta(minutes=20)
    assert plan.cost == pytest.approx((45 * 20 + 15 * 50 * 2) / 1000)


def test_prices_below_zero() -> None:
    plan = cheapest_start(HOUR, prices(5, 5, 5, 5, -2, -4, -4, -2, 5, 5), NOW)
    assert (plan.start, plan.cost) == (FIRST + 4 * SLOT, pytest.approx(-3))


def test_now_is_a_start_too_and_the_earliest_of_equals() -> None:
    assert cheapest_start(HOUR, prices(*[5] * 12), NOW).start == NOW


def test_the_run_fits_in_the_range_and_the_known_prices() -> None:
    known = prices(*[20] * 8, *[5] * 4)
    assert cheapest_start(HOUR, known, NOW).start == FIRST + timedelta(hours=2)
    assert cheapest_start(HOUR, known, NOW, latest=FIRST + timedelta(hours=2)).start == NOW
    assert cheapest_start(HOUR, known, NOW, latest=FIRST + timedelta(hours=1)) == Plan(problem=Problem.TOO_SHORT)
    assert cheapest_start(HOUR, known, NOW, earliest=FIRST + timedelta(hours=10)) == Plan(problem=Problem.NO_PRICES)
    assert cheapest_start(HOUR, {}, NOW) == Plan(problem=Problem.NO_PRICES)
    # Prices after a gap don't count as known.
    gap = {slot: price for slot, price in known.items() if slot != FIRST + 2 * SLOT}
    assert cheapest_start(HOUR, gap, NOW) == Plan(problem=Problem.NO_PRICES)


@pytest.mark.parametrize(
    ("now", "start", "end", "expected"),
    [
        ("10T11:00", "08:00", "16:00", ("10T08:00", "10T16:00")),
        ("10T17:00", "08:00", "16:00", ("11T08:00", "11T16:00")),
        ("10T06:00", "08:00", "16:00", ("10T08:00", "10T16:00")),
        ("10T23:00", "22:00", "06:00", ("10T22:00", "11T06:00")),
        ("10T03:00", "22:00", "06:00", ("09T22:00", "10T06:00")),
        ("10T12:00", "22:00", "06:00", ("10T22:00", "11T06:00")),
    ],
)
def test_the_daily_range(now: str, start: str, end: str, expected: tuple[str, str]) -> None:
    zone = ZoneInfo("Europe/Helsinki")

    def local(text: str) -> datetime:
        return datetime.fromisoformat(f"2026-01-{text}").replace(tzinfo=zone)

    ranges = daily_ranges(local(now), time.fromisoformat(start), time.fromisoformat(end))
    assert ranges[0] == tuple(local(text) for text in expected)
    assert len(ranges) == 3


def test_a_daily_range_over_the_change_to_summer_time() -> None:
    now = datetime(2026, 3, 28, 12, tzinfo=ZoneInfo("Europe/Helsinki"))
    start, end = daily_ranges(now, time(22), time(6))[0]
    assert (start.astimezone(UTC), end.astimezone(UTC)) == (datetime(2026, 3, 28, 20, tzinfo=UTC), datetime(2026, 3, 29, 3, tzinfo=UTC))


def test_hourly_prices_are_split_into_quarters() -> None:
    rows = [{"time": "2026-01-10T14:00:00+02:00", "price": -1.5}, {"time": "2026-01-10T15:00:00+02:00", "price": None}]
    assert read_prices({"prices_today": rows}) == {FIRST + n * SLOT: -1.5 for n in range(4)}


def test_the_other_price_format_with_a_gap() -> None:
    today = [{"start": FIRST + n * SLOT, "value": n} for n in (0, 1, 4)]
    # Tomorrow's list is empty until its prices come.
    assert read_prices({"raw_today": today, "raw_tomorrow": None}) == {FIRST + n * SLOT: n for n in (0, 1, 4)}
    assert read_prices({}) == {}


@pytest.mark.parametrize("start", [None, 1767225600])
def test_a_row_whose_start_is_no_time_is_refused(start) -> None:
    # Refused as the other unreadable lists are, and not with an error nobody catches.
    with pytest.raises(TypeError):
        read_prices({"prices_today": [{"time": start, "price": 0.1}]})
