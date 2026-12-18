"""Reads a new device's old runs from the recorder."""

from bisect import bisect_right
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from homeassistant.core import HomeAssistant, State
from homeassistant.util import dt as dt_util

from .const import CONF_POWER_ENTITY, CONF_PRICE_ENTITY, CONF_PROGRAM_ENTITIES, CONF_RUNNING_ENTITY, CONF_WATER_ENTITY, HISTORY
from .prices import SLOT, floor_slot
from .readings import is_on, program_of, read_number, read_power, read_water
from .runs import Detector, Run


@dataclass
class Found:
    """The runs and the prices of the recorder's time."""

    runs: list[Run] = field(default_factory=list)
    prices: dict[datetime, float] = field(default_factory=dict)


async def read_history(hass: HomeAssistant, options: Mapping[str, Any], detector: Detector, now: datetime) -> Found:
    """Return the old runs. The detector is left where the history ends, so a run under way goes on in it."""
    if "recorder" not in hass.config.components:
        return Found()
    # Only here, as Home Assistant can be without a recorder.
    from homeassistant.components.recorder import get_instance, history  # noqa: PLC0415

    entities = [
        options[CONF_POWER_ENTITY],
        options.get(CONF_RUNNING_ENTITY),
        options.get(CONF_WATER_ENTITY),
        options.get(CONF_PRICE_ENTITY),
    ]
    entities += options.get(CONF_PROGRAM_ENTITIES, [])

    def _read() -> Found:
        states = {
            entity: history.state_changes_during_period(
                # The price's attributes hold two days of prices in every state, and only the state is used.
                hass,
                now - HISTORY,
                now,
                entity,
                no_attributes=entity == options.get(CONF_PRICE_ENTITY),
                include_start_time_state=False,
            ).get(entity, [])
            for entity in entities
            if entity
        }
        return replay(options, detector, states, now)

    return await get_instance(hass).async_add_executor_job(_read)


def replay(options: Mapping[str, Any], detector: Detector, states: Mapping[str, list[State]], now: datetime) -> Found:
    """Run the recorded states through the detector in the order they came."""
    found = Found()
    power_entity, running_entity, water_entity = (options.get(key) for key in (CONF_POWER_ENTITY, CONF_RUNNING_ENTITY, CONF_WATER_ENTITY))
    programs = options.get(CONF_PROGRAM_ENTITIES, [])
    times = {entity: [state.last_updated for state in states[entity]] for entity in programs}

    def _at(entity: str, moment: datetime) -> State | None:
        index = bisect_right(times[entity], moment)
        return states[entity][index - 1] if index else None

    changes = sorted(
        ((state.last_updated, state) for entity in (power_entity, running_entity, water_entity) if entity for state in states[entity]),
        key=lambda change: change[0],
    )
    latest: dict[str, State] = {}
    for moment, state in changes:
        latest[state.entity_id] = state
        power = read_power(latest.get(power_entity))
        on = is_on(options, power, latest.get(running_entity) if running_entity else None)
        finished = detector.feed(moment, on, power, read_water(latest.get(water_entity)) if water_entity else None)
        if finished:
            found.runs.append(finished)
        if (run := detector.running) and run.program is None:
            run.program = program_of([_at(entity, moment) for entity in programs])
    if finished := detector.advance(now):
        found.runs.append(finished)

    # The list of coming prices is seldom recorded, but the price of each moment is the sensor's state.
    recorded = states.get(options.get(CONF_PRICE_ENTITY) or "", [])
    for index, state in enumerate(recorded):
        if (price := read_number(state)) is None:
            continue
        until = recorded[index + 1].last_updated if index + 1 < len(recorded) else now
        slot = floor_slot(state.last_updated + timedelta(minutes=1))
        while slot < until:
            found.prices[dt_util.as_utc(slot)] = price
            slot += SLOT
    return found
