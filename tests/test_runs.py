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


def test_the_devices_own_word_tells_loads_apart_and_waits_for_its_last_litres() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5), own_word=True)
    detector.feed(at(0), False, 0, 100)
    assert detector.feed(at(10), True, 600, 100) is None
    assert detector.feed(at(40), False, 5, 100) is None
    # The meter moves only after the device has said it is done, and the next load starts before the delay is over.
    detector.feed(at(40.1), False, 5, 130)
    first = detector.advance(at(41))
    assert first and (first.start, first.end, first.water) == (at(10), at(40), 30)
    detector.feed(at(42), True, 600, 130)
    detector.feed(at(60), False, 5, 150)
    second = detector.feed(at(60.5), True, 600, 155)
    assert second and (second.start, second.end, second.water) == (at(42), at(60), 25)
    assert detector.run and detector.run.start == at(60.5)
    # An entity that is gone for a while doesn't say that the run is over.
    detector.feed(at(70), None, None)
    detector.feed(at(74), True, 600)
    detector.feed(at(90), False, 0)
    assert detector.due() == at(91)
    third = detector.advance(at(91))
    assert third and (third.start, third.end, third.ignored) == (at(60.5), at(90), False)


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


def test_loads_stay_apart_over_a_restart_between_them() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5), own_word=True)
    detector.feed(at(0), False, 0, 100)
    detector.feed(at(10), True, 600, 100)
    detector.feed(at(40), False, 5, 130)
    stored = detector.as_dict()

    late = Detector(timedelta(minutes=2), timedelta(minutes=5), own_word=True)
    first = late.resume(stored, at(43))
    assert first and (first.start, first.end, first.water, first.ignored) == (at(10), at(40), 30, False)

    soon = Detector(timedelta(minutes=2), timedelta(minutes=5), own_word=True)
    assert soon.resume(stored, at(40.5)) is None
    first = soon.feed(at(40.8), True, 600, 130)
    assert first and (first.start, first.end) == (at(10), at(40))
    soon.feed(at(60), False, 5, 150)
    second = soon.advance(at(61))
    assert second and (second.start, second.end, second.water, second.ignored) == (at(40.8), at(60), 20, False)


def test_a_start_out_of_sight_is_unknown() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5))
    detector.feed(at(0), None, None)
    detector.feed(at(1), True, 600)
    detector.feed(at(30), False, 0)
    run = detector.advance(at(60))
    assert run and run.ignored


def test_a_run_has_the_water_since_its_start() -> None:
    def _run(*meter: float | None) -> Run | None:
        detector = Detector(timedelta(minutes=2), timedelta(minutes=5))
        detector.feed(at(0), False, 0, 90)
        for minute, reading in enumerate(meter):
            detector.feed(at(10 + minute * 5), True, 600, reading)
        # The meter's last word comes after the run, but before it is known to be over.
        detector.feed(at(30), False, 0, meter[-1])
        detector.feed(at(32), False, 0, meter[-1] and meter[-1] + 5)
        detector.resume(detector.as_dict(), at(33))
        return detector.advance(at(60))

    assert _run(100, 110, None, 125).water == 30
    # The meter started again from zero.
    assert _run(100, 110, 3).water == 18
    # A dip is not a start from zero.
    assert _run(100, 110, 109.9, 120).water == 25
    # A meter found during the run can't tell how much there was before that.
    assert _run(None, 110, 125).water is None


def test_a_run_stored_without_water_goes_on() -> None:
    detector = Detector(timedelta(minutes=2), timedelta(minutes=5))
    detector.feed(at(0), False, 0)
    detector.feed(at(10), True, 600)
    stored = {key: value for key, value in detector.as_dict().items() if key not in ("meter", "water")}
    detector.resume(stored, at(12))
    detector.feed(at(40), False, 0, 100)
    run = detector.advance(at(60))
    assert run.water is None
    assert Run.from_dict({key: value for key, value in run.as_dict().items() if key != "water"}) == run


def test_a_run_is_stored_whole() -> None:
    (run,), _ = play([(0, 600), (30, 0)], 60)
    assert Run.from_dict(run.as_dict()) == run
