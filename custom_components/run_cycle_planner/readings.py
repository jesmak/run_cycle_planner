"""What the states of a device's entities mean."""

from collections.abc import Mapping, Sequence
from typing import Any

from homeassistant.const import STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN, UnitOfPower
from homeassistant.core import State
from homeassistant.util.unit_conversion import PowerConverter

from .const import CONF_RUNNING_ENTITY, CONF_RUNNING_STATES, CONF_THRESHOLD

_UNKNOWN = (STATE_UNAVAILABLE, STATE_UNKNOWN)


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
    return " · ".join(state.state for state in states if state)
