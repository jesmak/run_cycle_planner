"""The action that answers when to start."""

from datetime import datetime, time, timedelta
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .planner import Problem, curve_cost
from .runs import MINUTE

SERVICE = "find_cheapest_start"
SCHEMA = vol.Schema(
    {
        vol.Required("config_entry_id"): str,
        vol.Optional("program"): str,
        vol.Optional("earliest"): cv.time,
        vol.Optional("ready_by"): cv.time,
    }
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the action."""
    hass.services.async_register(DOMAIN, SERVICE, _find, SCHEMA, supports_response=SupportsResponse.ONLY)


def _next(after: datetime, at: time) -> datetime:
    """Return the next time the clock shows the time, after a local moment."""
    moment = datetime.combine(after.date(), at, after.tzinfo)
    return moment if moment > after else datetime.combine(after.date() + timedelta(days=1), at, after.tzinfo)


def _error(key: str, **placeholders: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key, translation_placeholders=placeholders)


async def _find(call: ServiceCall) -> ServiceResponse:
    entry = call.hass.config_entries.async_get_entry(call.data["config_entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.state is not ConfigEntryState.LOADED:
        raise _error("no_device")
    controller = entry.runtime_data
    program = controller.chosen
    if name := call.data.get("program"):
        program = next((key for key, other in controller.plannable.items() if other.casefold() == name.casefold()), None)
        if program is None:
            raise _error("unknown_program", program=name)

    now = dt_util.now()
    earliest = _next(now, call.data["earliest"]) if "earliest" in call.data else None
    latest = _next(earliest or now, call.data["ready_by"]) if "ready_by" in call.data else None
    plan = controller.find_start(program, earliest and dt_util.as_utc(earliest), latest and dt_util.as_utc(latest))
    if plan.start is None or plan.cost is None or program is None:
        raise _error(plan.problem or Problem.NO_PRICES)

    curve = controller.curve_of(program) or []
    cost_now = curve_cost(curve, dt_util.utcnow(), controller.prices)
    answer: dict[str, Any] = {
        "program": controller.name_of(program),
        "start": dt_util.as_local(plan.start).isoformat(),
        "end": dt_util.as_local(plan.start + len(curve) * MINUTE).isoformat(),
        "cost": round(plan.cost * controller.price_scale, 4),
        "cost_now": None if cost_now is None else round(cost_now * controller.price_scale, 4),
        "currency": call.hass.config.currency,
    }
    return answer
