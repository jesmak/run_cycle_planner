"""Telling the runs from the power."""

from datetime import UTC, datetime, timedelta

import pytest

from custom_components.run_cycle_planner.runs import Detector, Run

START = datetime(2026, 1, 10, 12, tzinfo=UTC)


def at(minutes: float) -> datetime:
    return START + timedelta(minutes=minutes)


def play(readings: list[tuple[float, float | None]], until: float, shortest: float = 2, delay: float = 5) -> tuple[list[Run], Detector]:
    """Feed the readings to a detector with a 30 W threshold, off at first, as the minutes pass."""
    detector = Detector(timedelta(minutes=shortest), timedelta(minutes=delay))
    detector.feed(at(-60), False, 0)
    runs = [detector.feed(at(minute), None if power is None else power >= 30, power) for minute, power in readings]
    runs.append(detector.advance(at(until)))
    return [run for run in runs if run], detector


def test_a_run_ends_where_its_power_fell() -> None:
    (run,), _ = play([(0, 600), (30, 0)], 60)
    assert (run.start, run.end, run.energy) == (at(0), at(30), 0.3)
    assert len(run.curve) == 30
    assert run.curve[0] == 10


def test_a_pause_shorter_than_the_delay_belongs_to_the_run() -> None:
    (run,), _ = play([(0, 600), (10, 0), (14, 600), (20, 0)], 60)
    assert (run.end, len(run.curve)) == (at(20), 20)
    assert run.curve[9:15] == [10, 0, 0, 0, 0, 10]


def test_turning_the_drum_after_the_run_is_not_the_run() -> None:
    """A dryer that isn't emptied draws some 15 W for half an hour, with a dip every six minutes."""
    after = [(100 + minute, 9 if minute % 6 == 2 else 15) for minute in range(30)]
    runs, detector = play([(0, 450), (60, 130), (70, 480), (90, 110), *after, (130, 0)], 200)
    assert [run.end for run in runs] == [at(100)]
    assert detector.run is None


def test_short_bursts_are_no_runs() -> None:
    bursts = [reading for minute in range(0, 60, 10) for reading in ((minute, 300), (minute + 0.2, 0))]
    runs, detector = play(bursts, 100)
    assert runs == []
    assert detector.running is None


def test_a_missing_reading_is_bridged_with_the_power_before_it() -> None:
    (run,), _ = play([(0, 600), (10, None), (12, 600), (20, 0)], 60)
    assert run.energy == pytest.approx(0.2)
    (run,), _ = play([(0, 600), (10, None)], 60)
    assert (run.end, run.energy) == (at(10), 0.1)


def test_a_run_cut_by_missing_readings_is_ignored() -> None:
    (run,), _ = play([(0, 600), (10, None)], 60)
    assert run.ignored
    # Not one that was over before they stopped, or that they came back for in time.
    (run,), _ = play([(0, 600), (10, 0), (11, None)], 60)
    assert not run.ignored
    (run,), _ = play([(0, 600), (10, None), (12, 600), (20, 0)], 60)
    assert not run.ignored
    (run,), _ = play([(0, 600), (10, None), (12, 0)], 60)
    assert not run.ignored


def test_when_the_next_thing_is_due() -> None:
    _, detector = play([(0, 600)], 1)
    assert detector.due() == at(2)
    _, detector = play([(0, 600)], 10)
    assert detector.due() is None
    _, detector = play([(0, 600), (10, 0)], 12)
    assert detector.due() == at(15)


def test_a_device_found_on_has_an_unknown_start() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5))
    detector.feed(at(0), True, 600)
    detector.feed(at(30), False, 0)
    run = detector.advance(at(60))
    assert run and run.ignored


def test_a_run_goes_on_over_a_short_restart_and_ends_with_a_long_one() -> None:
    _, before = play([(0, 600)], 10)
    after = Detector(timedelta(minutes=2), timedelta(minutes=5))
    assert after.resume(before.as_dict(), at(14)) is None
    # The sensors aren't there at once.
    after.feed(at(14), False, None)
    after.feed(at(15), True, 600)
    after.feed(at(20), False, 0)
    run = after.advance(at(30))
    assert run and (run.start, run.end) == (at(0), at(20))
    assert run.energy == pytest.approx(0.2)

    late = Detector(timedelta(minutes=2), timedelta(minutes=5))
    run = late.resume(before.as_dict(), at(60))
    assert run and (run.end, len(run.curve)) == (at(10), 10)
    # How it went on is not known.
    assert run.ignored


def test_a_start_out_of_sight_is_unknown() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5))
    detector.feed(at(0), None, None)
    detector.feed(at(1), True, 600)
    detector.feed(at(30), False, 0)
    run = detector.advance(at(60))
    assert run and run.ignored


def test_a_run_is_stored_whole() -> None:
    (run,), _ = play([(0, 600), (30, 0)], 60)
    assert Run.from_dict(run.as_dict()) == run
