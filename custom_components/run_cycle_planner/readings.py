"""What the states of a device's entities mean."""

from collections.abc import Mapping, Sequence
from datetime import datetime
from typing import Any

from homeassistant.const import STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN, UnitOfPower, UnitOfVolume
from homeassistant.core import HomeAssistant, State, split_entity_id
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.translation import async_translate_state
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import PowerConverter, VolumeConverter

from .const import CONF_RUNNING_ENTITY, CONF_RUNNING_STATES, CONF_THRESHOLD

_UNKNOWN = (STATE_UNAVAILABLE, STATE_UNKNOWN)
# Between the states that name a program together.
_JOINED = " · "


def read_number(state: State | None) -> float | None:
    """Return a sensor's number."""
    if state is None or state.state in _UNKNOWN:
        return None
    try:
        return float(state.state)
    except ValueError:
        return None


def read_power(state: State | None) -> float | None:
    """Return a power sensor's reading in watts."""
    if (value := read_number(state)) is None or state is None:
        return None
    return PowerConverter.convert(value, state.attributes.get("unit_of_measurement", UnitOfPower.WATT), UnitOfPower.WATT)


def read_water(state: State | None) -> float | None:
    """Return a water meter's reading in litres."""
    if (value := read_number(state)) is None or state is None:
        return None
    return VolumeConverter.convert(value, state.attributes.get("unit_of_measurement", UnitOfVolume.LITERS), UnitOfVolume.LITERS)


def read_time(state: State | None) -> datetime | None:
    """Return a timestamp sensor's time."""
    return None if state is None else dt_util.parse_datetime(state.state)


def is_on(options: Mapping[str, Any], power: float | None, running: State | None) -> bool | None:
    """Tell whether the device runs, if it's known: by its own word if it has one, and otherwise by its power."""
    if options.get(CONF_RUNNING_ENTITY):
        if running is None or running.state in _UNKNOWN:
            return None
        return running.state in (options.get(CONF_RUNNING_STATES) or [STATE_ON])
    return None if power is None else power >= options[CONF_THRESHOLD]


def program_of(states: Sequence[State | None]) -> str | None:
    """Return the program that the states name together, once all of them are known."""
    if not states or any(state is None or state.state in (*_UNKNOWN, "") for state in states):
        return None
    return _JOINED.join(state.state for state in states if state)


def program_name(hass: HomeAssistant, entities: Sequence[str], program: str) -> str:
    """Return the program as Home Assistant shows the states that name it, which can be codes with a translation."""
    registry = er.async_get(hass)

    def _shown(entity_id: str, state: str) -> str:
        if (entry := registry.async_get(entity_id)) is None:
            return state
        device_class = entry.device_class or entry.original_device_class
        return async_translate_state(hass, state, split_entity_id(entity_id)[0], entry.platform, entry.translation_key, device_class)

    states = program.split(_JOINED)
    # A program from before an entity was added has fewer states than there are entities.
    return _JOINED.join([*map(_shown, entities, states), *states[len(entities) :]])
