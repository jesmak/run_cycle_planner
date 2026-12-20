"""Tells a device's runs from its power, the same way from the recorder's history and as the readings come."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta
from math import ceil
from typing import Any

MINUTE = timedelta(minutes=1)
# A run goes on over a restart of Home Assistant no longer than this, with the power it had before.
_LONGEST_GAP = timedelta(minutes=15)
# A device that says itself that it is off is done, but its last readings, such as the water's, can come after that.
_LAST_READINGS = timedelta(minutes=1)


@dataclass
class Run:
    """A finished run. Its curve is the energy of each minute, in watt-hours."""

    id: str
    start: datetime
    end: datetime
    energy: float
    cost: float | None = None
    program: str | None = None
    ignored: bool = False
    curve: list[float] | None = None
    # In litres.
    water: float | None = None

    def as_dict(self) -> dict[str, Any]:
        """Return the run for storage or the card."""
        return asdict(self) | {"start": self.start.isoformat(), "end": self.end.isoformat()}

    @classmethod
    def from_dict(cls, data: Mapping[str, Any]) -> Run:
        """Return a stored run."""
        return cls(**{**data, "start": datetime.fromisoformat(data["start"]), "end": datetime.fromisoformat(data["end"])})


@dataclass
class OpenRun:
    """A run under way, or power that isn't known to be a run yet."""

    start: datetime
    curve: list[float] = field(default_factory=list)
    # How long the device has been on in all, without the pauses.
    on_time: timedelta = timedelta()
    low_since: datetime | None = None
    confirmed: bool = False
    # Whether its start or its end was missed, as of a device that was already on when it was first read.
    partial: bool = False
    # Whether it is low only because its readings stopped, so how it went on is not known.
    cut: bool = False
    program: str | None = None
    # The water meter's latest reading, and the litres since the start. A run whose start had no reading gets neither.
    meter: float | None = None
    water: float = 0

    def read_meter(self, reading: float) -> None:
        """Add the water since the last reading.

        A meter that has gone down by over a tenth has started again from zero, as in Home Assistant's statistics. A
        smaller dip is left out.
        """
        if self.meter is None or 0.9 * self.meter <= reading < self.meter:
            return
        self.water += reading - self.meter if reading >= self.meter else reading
        self.meter = reading

    def add(self, since: datetime, until: datetime, power: float) -> None:
        """Add the energy of a steady power between two moments to the minutes it belongs to."""
        while since < until:
            index = (since - self.start) // MINUTE
            part = min(until, self.start + (index + 1) * MINUTE)
            self.curve.extend([0.0] * (index + 1 - len(self.curve)))
            self.curve[index] += power * ((part - since) / timedelta(hours=1))
            since = part

    def finished(self, end: datetime) -> Run:
        """Return the run as it was when it ended, without the low power after that."""
        curve = self.curve[: max(1, ceil((end - self.start) / MINUTE))]
        return Run(
            id=self.start.isoformat(),
            start=self.start,
            end=end,
            energy=round(sum(curve) / 1000, 5),
            program=self.program,
            ignored=self.partial or self.cut,
            curve=[round(energy, 3) for energy in curve],
            water=None if self.meter is None else round(self.water, 1),
        )


class Detector:
    """Follows one device. Times have to come in order."""

    def __init__(self, shortest: timedelta, delay: timedelta, own_word: bool = False) -> None:
        """Take how long a run has to be at least, and how long the device has to be off for the run to be over.

        A device whose own word tells whether it is on has no pauses to wait out, so the delay is only for not knowing.
        """
        self._shortest = shortest
        self._delay = delay
        self._own_word = own_word
        self.run: OpenRun | None = None
        self._on = False
        self._power = 0.0
        self._last: datetime | None = None
        # A device that is on before it has been seen off has started at an unknown time.
        self._seen_off = False

    @property
    def running(self) -> OpenRun | None:
        """Return the run under way once it is known to be one."""
        return self.run if self.run and self.run.confirmed else None

    def _over(self, run: OpenRun) -> datetime | None:
        """Return when a run whose device is off is over."""
        if run.low_since is None:
            return None
        return run.low_since + (_LAST_READINGS if self._own_word and not run.cut else self._delay)

    def due(self) -> datetime | None:
        """Return when the run is confirmed or over if nothing changes before that."""
        if self.run is None or self._last is None:
            return None
        if over := self._over(self.run):
            return over
        return None if self.run.confirmed else self._last + self._shortest - self.run.on_time

    def feed(self, now: datetime, on: bool | None, power: float | None, meter: float | None = None) -> Run | None:
        """Take a reading, and return the run that it or the time before it ended.

        Not knowing whether the device is on counts as off, but a start after it has an unknown time, and so does the
        end of a run that it ends. A missing power leaves the last one.
        """
        finished = self.advance(now)
        self._on = bool(on)
        if power is not None:
            self._power = power
        if on:
            if self._own_word and self.run and self.run.low_since and not self.run.cut:
                if meter is not None:
                    self.run.read_meter(meter)
                finished = self._end(self.run.low_since)
            if self.run is None:
                self.run = OpenRun(start=now, partial=not self._seen_off, meter=meter)
            self.run.low_since, self.run.cut = None, False
        else:
            self._seen_off = on is not None
            if self.run and self.run.low_since is None:
                self.run.low_since, self.run.cut = now, on is None
            elif self.run and on is not None:
                self.run.cut = False
        if self.run and meter is not None:
            self.run.read_meter(meter)
        return self.advance(now) or finished

    def advance(self, now: datetime) -> Run | None:
        """Let the time pass, and return the run that ended by it."""
        last, self._last = self._last or now, now
        if (run := self.run) is None:
            return None
        run.add(last, now, self._power)
        if self._on:
            run.on_time += now - last
        if run.on_time >= self._shortest:
            run.confirmed = True
        if run.low_since and (over := self._over(run)) and now >= over:
            return self._end(run.low_since)
        return None

    def _end(self, end: datetime) -> Run | None:
        run, self.run = self.run, None
        return run.finished(end) if run and run.confirmed else None

    def as_dict(self) -> dict[str, Any] | None:
        """Return the run under way for storage."""
        if self.run is None or self._last is None:
            return None
        run = self.run
        return {
            "start": run.start.isoformat(),
            "curve": [round(energy, 3) for energy in run.curve],
            "on_time": run.on_time.total_seconds(),
            "low_since": run.low_since.isoformat() if run.low_since else None,
            "confirmed": run.confirmed,
            "partial": run.partial,
            "cut": run.cut,
            "program": run.program,
            "meter": run.meter,
            "water": run.water,
            "last": self._last.isoformat(),
            "power": self._power,
            "on": self._on,
        }

    def resume(self, data: Mapping[str, Any], now: datetime) -> Run | None:
        """Go on with a stored run, or return it as it was if Home Assistant was away for too long."""
        self._last, self._power, self._on = datetime.fromisoformat(data["last"]), data["power"], data["on"]
        self._seen_off = True
        self.run = OpenRun(
            start=datetime.fromisoformat(data["start"]),
            curve=list(data["curve"]),
            on_time=timedelta(seconds=data["on_time"]),
            low_since=datetime.fromisoformat(data["low_since"]) if data["low_since"] else None,
            confirmed=data["confirmed"],
            partial=data["partial"],
            cut=data["cut"],
            program=data["program"],
            meter=data.get("meter"),
            water=data.get("water", 0),
        )
        if now - self._last > _LONGEST_GAP:
            # Whether it has run on is not known, and a device found on has started at an unknown time again.
            self._seen_off = False
            self.run.partial |= self.run.low_since is None
            end, self._last = self.run.low_since or self._last, now
            return self._end(end)
        return self.advance(now)
