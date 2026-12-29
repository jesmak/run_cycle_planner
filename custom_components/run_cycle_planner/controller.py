"""Follows one device: its runs, its programs and the cheapest start of the chosen one."""

import logging
from collections import Counter
from collections.abc import Callable, Mapping
from datetime import datetime, time, timedelta
from typing import Any
from uuid import uuid4

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, STATE_UNAVAILABLE
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, State, callback
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_state_change_event, async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    AVERAGED,
    CONF_END_DELAY,
    CONF_END_ENTITY,
    CONF_PLANNING,
    CONF_POWER_ENTITY,
    CONF_PRICE_ENTITY,
    CONF_PRICE_UNIT,
    CONF_PROGRAM_ENTITIES,
    CONF_RANGE_END,
    CONF_RANGE_START,
    CONF_RUNNING_ENTITY,
    CONF_SHORTEST_RUN,
    CONF_WATER_ENTITY,
    CURVES_KEPT,
    DOMAIN,
    UNIT_HUNDREDTHS,
)
from .history import read_history
from .planner import STEP, Plan, Problem, average_curve, cheapest_start, curve_cost, daily_ranges, guess, recognize
from .prices import floor_slot, read_prices
from .readings import is_on, program_name, program_of, read_number, read_power, read_time, read_water
from .runs import MINUTE, Detector, OpenRun, Run

_LOGGER = logging.getLogger(__name__)

# A run under way is saved this often, for a crash or a power cut.
_SAVE_WHILE_RUNNING = timedelta(minutes=5)
_PAST_PRICES = timedelta(days=2)
# Longer than any appliance's run, so a device's own end past it is a wrong one.
_LONGEST_RUN = timedelta(days=1)
# A run under way is compared every minute with the latest runs without a program, at most this many.
_UNNAMED_COMPARED = 20


class Controller:
    """One device and its runs."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Take the settings of the entry."""
        self.hass = hass
        self.entry = entry
        self.options: Mapping[str, Any] = entry.options
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry.entry_id}")
        self._listeners: set[Callable[[], None]] = set()
        self._event_listener: Callable[[str, dict[str, Any]], None] | None = None
        self._unsubscribe: list[CALLBACK_TYPE] = []
        self._timer: CALLBACK_TYPE | None = None
        self.entity_keys: set[str] = set()
        self.detector = new_detector(entry.options)
        self._announced: OpenRun | None = None
        # The oldest first.
        self.runs: list[Run] = []
        # Each program's name by its ID. One that the device reports has what it reports as its ID, and as its name until
        # it is renamed.
        self.programs: dict[str, str] = {}
        self._curves: dict[str, list[float]] = {}
        self.chosen: str | None = None
        # The program that the run under way looks like so far. It isn't given to the run, which is recognized once it is over.
        self.guessed: str | None = None
        self.totals: dict[str, float] = {"count": 0, "energy": 0.0, "cost": 0.0}
        self.prices: dict[datetime, float] = {}
        self.plan = Plan(problem=Problem.NO_PROGRAM)
        self._unreadable = False
        self._saved = dt_util.utcnow()
        # What the device said last, as its program is chosen when it changes and not over the user's choice.
        self._reported: str | None = None

    # Storage

    async def async_load(self) -> None:
        """Read what is stored, or the old runs from the recorder the first time."""
        now = dt_util.utcnow()
        if data := await self._store.async_load():
            self.runs = [Run.from_dict(run) for run in data["runs"]]
            self.programs = data["programs"]
            self.chosen = data["chosen"]
            self._reported = data["reported"]
            self.totals = data["totals"]
            self.prices = {datetime.fromisoformat(slot): price for slot, price in data["prices"].items()}
            # A run that ended while Home Assistant was away is recognized by them.
            self._average()
            if stored := data["run"]:
                if not self.options.get(CONF_WATER_ENTITY):
                    # Without the meter the rest of the run's water stays unknown.
                    stored = {**stored, "meter": None}
                if run := self.detector.resume(stored, now):
                    self._finish(run, tell=False)
        else:
            found = await read_history(self.hass, self.options, self.detector, now)
            self.prices = found.prices
            for run in found.runs:
                self._finish(run, tell=False)
            # Saved at once, or every start would read the history again until the next run ends.
            self._save()
        # A run known from before is not a new one.
        self._announced = self.detector.running
        self._learn()

    async def async_start(self) -> None:
        """Follow the device and the price."""
        # Readings come back one by one after a restart, so a run goes on only until its power is known again.
        single = (CONF_POWER_ENTITY, CONF_RUNNING_ENTITY, CONF_END_ENTITY, CONF_WATER_ENTITY)
        watched = [*(self.options.get(key) for key in single), *self.options.get(CONF_PROGRAM_ENTITIES, [])]
        self._unsubscribe = [
            async_track_state_change_event(self.hass, [entity for entity in watched if entity], self._device_changed),
            async_track_time_change(self.hass, self._minute_passed, second=0),
            self.hass.bus.async_listen(EVENT_HOMEASSISTANT_STOP, self._stopping),
        ]
        if price := self.options.get(CONF_PRICE_ENTITY):
            self._unsubscribe.append(async_track_state_change_event(self.hass, [price], self._price_changed))
        self._read_price()
        self._read_device()

    async def async_stop(self) -> None:
        """Stop following and save."""
        for unsubscribe in self._unsubscribe:
            unsubscribe()
        if self._timer:
            self._timer()
        await self._store.async_save(self._data())

    @callback
    def _stopping(self, event: Event) -> None:
        # Home Assistant doesn't unload the entry when it stops, and a run under way would come back as it was minutes ago.
        self._save()

    async def async_remove(self) -> None:
        """Remove what is stored."""
        await self._store.async_remove()

    def _data(self) -> dict[str, Any]:
        return {
            "runs": [run.as_dict() for run in self.runs],
            "programs": self.programs,
            "chosen": self.chosen,
            "reported": self._reported,
            "totals": self.totals,
            "prices": {slot.isoformat(): price for slot, price in self.prices.items()},
            "run": self.detector.as_dict(),
        }

    # Listeners

    def add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        """Call the listener after every change."""
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    def set_event_listener(self, listener: Callable[[str, dict[str, Any]], None]) -> None:
        """Take the event entity's listener."""
        self._event_listener = listener

    @callback
    def _changed(self) -> None:
        for listener in list(self._listeners):
            listener()

    # The device

    @property
    def planning(self) -> bool:
        """Return whether starts are planned for the device."""
        return self.options[CONF_PLANNING]

    @property
    def run(self) -> OpenRun | None:
        """Return the run under way."""
        return self.detector.running

    @property
    def reports_program(self) -> bool:
        """Return whether the device tells its program itself."""
        return bool(self.options.get(CONF_PROGRAM_ENTITIES))

    def _state(self, key: str) -> State | None:
        """Return the state of the entity in a setting, if there is one."""
        entity = self.options.get(key)
        return self.hass.states.get(entity) if entity else None

    @callback
    def _device_changed(self, event: Event[EventStateChangedData]) -> None:
        self._read_device()

    @callback
    def _read_device(self) -> None:
        now = dt_util.utcnow()
        power = read_power(self._state(CONF_POWER_ENTITY))
        on = is_on(self.options, power, self._state(CONF_RUNNING_ENTITY))
        finished = self.detector.feed(now, on, power, read_water(self._state(CONF_WATER_ENTITY)))
        # A reading of an idle device changes nothing the entities show, unless the device chose another program.
        followed = self._follow_program()
        self._advanced(finished, tell=bool(finished or self.run or followed))

    @callback
    def _minute_passed(self, now: datetime) -> None:
        # The detector takes its times in order, and the timer's own time can be behind the last reading's.
        now = dt_util.utcnow()
        finished = self.detector.advance(now)
        if now.minute % 15 == 0:
            self._read_price()
        # Starts are planned on five-minute steps, and a change of prices or of the program replans at once.
        if now.minute % (STEP // MINUTE) == 0:
            self._replan()
        self._guess(now)
        self._advanced(finished)

    @callback
    def _guess(self, now: datetime) -> None:
        """Guess the program of the run under way from its whole minutes."""
        run = self.run
        if run is None or run.partial or run.program or self.reports_program:
            self.guessed = None
            return
        unnamed = [past.curve for past in self.runs if past.curve and not past.program and not past.ignored]
        self.guessed = guess(run.curve[: (now - run.start) // MINUTE], self._curves, unnamed[-_UNNAMED_COMPARED:])

    @callback
    def _time_is_due(self, now: datetime) -> None:
        self._timer = None
        self._advanced(self.detector.advance(dt_util.utcnow()))

    @callback
    def _advanced(self, finished: Run | None, tell: bool = True) -> None:
        """Tell what the detector came to, and wait for what it waits for."""
        if finished:
            self.guessed = None
            self._finish(finished)
        if (run := self.run) and run is not self._announced:
            self._announced = run
            if run.program is None:
                run.program = self._reported_program()
            self._tell("started", {"start": run.start.isoformat(), "program": self.name_of(run.program)})
        if self._timer:
            self._timer()
            self._timer = None
        if due := self.detector.due():
            self._timer = async_track_point_in_utc_time(self.hass, self._time_is_due, max(due, dt_util.utcnow()))
        if run and dt_util.utcnow() - self._saved >= _SAVE_WHILE_RUNNING:
            self._save()
        if tell:
            self._changed()

    @callback
    def _finish(self, run: Run, tell: bool = True) -> None:
        cost = curve_cost(run.curve or [], run.start, self.prices)
        run.cost = None if cost is None else round(cost * self.price_scale, 5)
        if not self.planning:
            run.curve = None
        elif run.program is None and run.curve and not run.ignored and not self.reports_program:
            run.program = recognize(run.curve, self._curves)
        if run.program:
            self.programs.setdefault(run.program, run.program)
        self.runs.append(run)
        self.totals["count"] += 1
        self.totals["energy"] += run.energy
        self.totals["cost"] += run.cost or 0
        if tell:
            self._learn()
            self._save()
            data = run.as_dict()
            told = {key: data[key] for key in ("start", "end", "energy", "cost", "water")}
            self._tell("finished", told | {"program": self.name_of(run.program), "minutes": round((run.end - run.start) / MINUTE)})

    @callback
    def _tell(self, event: str, data: dict[str, Any]) -> None:
        if self._event_listener:
            self._event_listener(event, data)

    def _save(self) -> None:
        self._saved = dt_util.utcnow()
        self._store.async_delay_save(self._data, 1)

    # Programs

    def _reported_program(self) -> str | None:
        entities = self.options.get(CONF_PROGRAM_ENTITIES, [])
        return program_of([self.hass.states.get(entity) for entity in entities])

    def _follow_program(self) -> bool:
        """Choose the program the device has been set to, and give it to the run that didn't have it yet.

        Return whether the device chose another program.
        """
        if not (program := self._reported_program()):
            return False
        if self.run and self.run.program is None:
            self.run.program = program
        if program == self._reported:
            return False
        self._reported = program
        if program in self._curves:
            self.chosen = program
            self._replan()
        self._save()
        return True

    def name_of(self, program: str | None) -> str | None:
        """Return a program's name."""
        return None if program is None else self.names.get(program, program)

    @property
    def names(self) -> dict[str, str]:
        """Return each program's name as it is shown, the run's under way included. No two are the same."""
        programs = self.programs if not self.run or not self.run.program else {self.run.program: self.run.program} | self.programs
        entities = self.options.get(CONF_PROGRAM_ENTITIES, [])
        names = {program: name if name != program else program_name(self.hass, entities, program) for program, name in programs.items()}
        # Devices have several codes for what is translated the same. The action finds a program by its name in any case.
        used = Counter(name.casefold() for name in names.values())
        return {
            program: f"{name} ({program})" if used[name.casefold()] > 1 and programs[program] == program else name
            for program, name in names.items()
        }

    def curve_of(self, program: str) -> list[float] | None:
        """Return a program's average curve, if any of its runs has one."""
        return self._curves.get(program)

    @property
    def plannable(self) -> dict[str, str]:
        """Return the names of the programs that can be planned, the latest used first."""
        order = {run.program: index for index, run in enumerate(self.runs)}
        names = self.names
        return {program: names[program] for program in sorted(self._curves, key=lambda program: -order[program])}

    @property
    def runs_ignored(self) -> bool:
        """Tell whether there are programs to plan only if one of their ignored runs is taken back."""
        return not self._curves and any(run.ignored and run.program and run.curve for run in self.runs)

    @callback
    def _learn(self) -> None:
        """Work the programs out of the runs: which there are, and each one's curve."""
        used = {run.program for run in self.runs}
        if self.run:
            used.add(self.run.program)
        self.programs = {program: name for program, name in self.programs.items() if program in used}
        needed = self._average()
        for run in self.runs[:-CURVES_KEPT]:
            if run.id not in needed:
                run.curve = None
        if self.chosen not in self._curves:
            self.chosen = next(iter(self.plannable), None)
        self._replan()

    def _average(self) -> set[str]:
        """Work out each program's curve, and return the IDs of the runs it is the average of."""
        latest: dict[str, list[Run]] = {}
        for run in reversed(self.runs):
            if run.program and run.curve and not run.ignored and len(latest.setdefault(run.program, [])) < AVERAGED:
                latest[run.program].append(run)
        self._curves = {program: average_curve([run.curve for run in runs if run.curve]) for program, runs in latest.items() if runs}
        return {run.id for runs in latest.values() for run in runs}

    @callback
    def choose(self, program: str) -> None:
        """Choose the program to plan. It says nothing of a run under way."""
        self.chosen = program
        self._replan()
        self._save()
        self._changed()

    @callback
    def change_run(self, run_id: str, changes: Mapping[str, Any]) -> None:
        """Give a run a program, an old one by its ID or a new one by its name, or ignore it or take that back."""
        run = next((run for run in self.runs if run.id == run_id), None)
        if run is None:
            raise ValueError("not_found")
        if "new_program" in changes:
            run.program = self._add_program(changes["new_program"])
        elif "program" in changes:
            if changes["program"] is not None and changes["program"] not in self.programs:
                raise ValueError("not_found")
            run.program = changes["program"]
        run.ignored = changes.get("ignored", run.ignored)
        self._learn()
        self._save()
        self._changed()

    @callback
    def remove_run(self, run_id: str) -> None:
        """Remove a run for good. The totals keep it, as its energy was used, and a program goes with its last run."""
        if not any(run.id == run_id for run in self.runs):
            raise ValueError("not_found")
        self.runs = [run for run in self.runs if run.id != run_id]
        self._learn()
        self._save()
        self._changed()

    def _add_program(self, name: str) -> str:
        program = uuid4().hex
        self.programs[program] = self._free_name(program, name)
        return program

    @callback
    def rename_program(self, program: str, name: str) -> None:
        """Change a program's name."""
        if program not in self.programs:
            raise ValueError("not_found")
        self.programs[program] = self._free_name(program, name)
        self._save()
        self._changed()

    @callback
    def remove_program(self, program: str) -> None:
        """Remove a program, which leaves its runs without one."""
        if program not in self.programs:
            raise ValueError("not_found")
        for run in (*self.runs, *([self.run] if self.run else [])):
            if run.program == program:
                run.program = None
        self._learn()
        self._save()
        self._changed()

    def _free_name(self, program: str, name: str) -> str:
        if not (name := name.strip()):
            raise ValueError("no_name")
        if name.casefold() in [other.casefold() for key, other in self.names.items() if key != program]:
            raise ValueError("name_in_use")
        return name

    # Prices and the plan

    @property
    def price_scale(self) -> float:
        """Return what turns the price's unit into currency."""
        return 0.01 if self.options.get(CONF_PRICE_UNIT) == UNIT_HUNDREDTHS else 1.0

    @callback
    def _price_changed(self, event: Event[EventStateChangedData]) -> None:
        self._read_price()
        self._replan()
        self._changed()

    @callback
    def _read_price(self) -> None:
        if not (entity := self.options.get(CONF_PRICE_ENTITY)) or not (state := self.hass.states.get(entity)):
            return
        # The prices known before still hold while the sensor is away.
        if state.state == STATE_UNAVAILABLE:
            return
        now = dt_util.utcnow()
        try:
            listed = read_prices(state.attributes)
            self._unreadable = False
        except (KeyError, TypeError, ValueError) as error:
            listed = {}
            if not self._unreadable:
                _LOGGER.warning("The prices of %s can't be read: %r", entity, error)
            self._unreadable = True
        # Coming prices are only what the sensor has now, and the past ones stay for a run's cost.
        since = min(now - _PAST_PRICES, self.run.start if self.run else now)
        self.prices = {slot: price for slot, price in self.prices.items() if since <= slot <= now} | listed
        if not listed and (price := read_number(state)) is not None:
            self.prices[floor_slot(now)] = price

    @property
    def default_ranges(self) -> list[tuple[datetime, datetime]]:
        """Return the device's daily range on its next days, if it has one."""
        start, end = self.options.get(CONF_RANGE_START), self.options.get(CONF_RANGE_END)
        return daily_ranges(dt_util.now(), time.fromisoformat(start), time.fromisoformat(end)) if start and end else []

    def find_start(self, program: str | None, earliest: datetime | None = None, latest: datetime | None = None) -> Plan:
        """Return the cheapest start of a program in a range, without one in the device's own."""
        if program is None or not (curve := self._curves.get(program)):
            return Plan(problem=Problem.NO_PROGRAM)
        now = dt_util.utcnow()
        if earliest is None and latest is None and (ranges := self.default_ranges):
            earliest, latest = (dt_util.as_utc(moment) for moment in ranges[0])
        return cheapest_start(curve, self.prices, now, earliest, latest)

    @callback
    def _replan(self) -> None:
        if self.planning:
            self.plan = self.find_start(self.chosen)

    @property
    def cost_now(self) -> float | None:
        """Return what the chosen program costs if started now, in the prices' unit."""
        curve = self._curves.get(self.chosen) if self.chosen else None
        return curve_cost(curve, dt_util.utcnow(), self.prices) if curve else None

    @property
    def run_end(self) -> datetime | None:
        """Return when the run under way ends, if the device tells it or its program is known or guessed, and it isn't over that time."""
        if not (run := self.run):
            return None
        end = self.reported_end
        program = run.program or self.guessed
        if end is None and program and (curve := self._curves.get(program)):
            end = run.start + len(curve) * MINUTE
        return end if end and end > dt_util.utcnow() else None

    @property
    def reported_end(self) -> datetime | None:
        """Return when the device itself says that the run under way ends.

        A time from before the run is the last run's, and one more than a day after its start is no run's end.
        """
        end = read_time(self._state(CONF_END_ENTITY))
        return end if end and self.run and self.run.start < end <= self.run.start + _LONGEST_RUN else None

    @property
    def run_cost(self) -> float | None:
        """Return what the run under way has cost so far, in the prices' unit."""
        return curve_cost(self.run.curve, self.run.start, self.prices) if self.run else None


def new_detector(options: Mapping[str, Any]) -> Detector:
    """Return a detector with the device's settings."""
    return Detector(
        timedelta(minutes=options[CONF_SHORTEST_RUN]),
        timedelta(minutes=options[CONF_END_DELAY]),
        own_word=bool(options.get(CONF_RUNNING_ENTITY)),
    )
