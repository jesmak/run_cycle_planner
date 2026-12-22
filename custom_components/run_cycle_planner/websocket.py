"""The websocket commands the cards read what isn't in the entities with, and edits the runs and the programs with."""

from collections import Counter
from collections.abc import Callable
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er

from .const import CONF_ICON, CONF_POWER_ENTITY, CONF_PRICE_ENTITY, CONF_SHOWN_ENTITIES, CONF_WARNING_ENTITIES, CURVES_KEPT, DOMAIN
from .controller import Controller


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands."""
    for command in (
        ws_devices,
        ws_device,
        ws_runs,
        ws_calendar,
        ws_change_run,
        ws_remove_run,
        ws_rename_program,
        ws_remove_program,
    ):
        websocket_api.async_register_command(hass, command)


def _controller(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> Controller | None:
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.state is not ConfigEntryState.LOADED:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "No such device")
        return None
    return entry.runtime_data


def _device(controller: Controller) -> dict[str, str | None]:
    entry = controller.entry
    return {"entry_id": entry.entry_id, "name": entry.title, "icon": entry.options.get(CONF_ICON)}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/devices", vol.Optional("unplanned", default=False): bool})
@callback
def ws_devices(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the devices that are planned, or all of them, as those that only record their runs have a calendar too."""
    controllers = [entry.runtime_data for entry in hass.config_entries.async_loaded_entries(DOMAIN)]
    connection.send_result(msg["id"], [_device(controller) for controller in controllers if controller.planning or msg["unplanned"]])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/device", vol.Required("entry_id"): str})
@callback
def ws_device(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a device's entities, prices and programs, and its run under way. Prices and costs are in the currency."""
    if (controller := _controller(hass, connection, msg)) is None:
        return
    entry = controller.entry
    prefix = f"{entry.entry_id}_"
    entities = er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
    scale = controller.price_scale
    connection.send_result(
        msg["id"],
        {
            **_device(controller),
            "entities": {entity.unique_id.removeprefix(prefix): entity.entity_id for entity in entities},
            "currency": hass.config.currency,
            "priced": CONF_PRICE_ENTITY in entry.options,
            "prices": [[slot.isoformat(), round(price * scale, 6)] for slot, price in sorted(controller.prices.items())],
            "ranges": [[start.isoformat(), end.isoformat()] for start, end in controller.default_ranges],
            "programs": [
                {"id": program, "name": name, "curve": [round(energy, 2) for energy in controller.curve_of(program) or []]}
                for program, name in controller.plannable.items()
            ],
            "program": controller.chosen,
            "reports_program": controller.reports_program,
            "power": entry.options[CONF_POWER_ENTITY],
            "shown": entry.options.get(CONF_SHOWN_ENTITIES, []),
            "warnings": entry.options.get(CONF_WARNING_ENTITIES, []),
            "runs": len(controller.runs),
            "runs_ignored": controller.runs_ignored,
            "run": _run_under_way(controller),
        },
    )


def _run_under_way(controller: Controller) -> dict[str, Any] | None:
    if (run := controller.run) is None:
        return None
    cost, end = controller.run_cost, controller.reported_end
    return {
        "start": run.start.isoformat(),
        # Only when the device tells it. The card works it out from the program otherwise.
        "end": end.isoformat() if end else None,
        "program": run.program,
        "program_name": controller.name_of(run.program),
        "guessed": controller.guessed,
        "cost": None if cost is None else round(cost * controller.price_scale, 5),
        "energy": round(sum(run.curve) / 1000, 4),
        "curve": [round(energy, 2) for energy in run.curve],
        "water": None if run.meter is None else round(run.water, 1),
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/runs", vol.Required("entry_id"): str})
@callback
def ws_runs(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a device's latest runs, the newest first, and all its programs with how many runs each has, the ignored ones apart."""
    if controller := _controller(hass, connection, msg):
        counts = Counter((run.program, run.ignored) for run in controller.runs)
        runs = [run.as_dict() | {"curve": [round(wh, 2) for wh in run.curve or []]} for run in reversed(controller.runs[-CURVES_KEPT:])]
        programs = [
            {"id": program, "name": name, "runs": counts[program, False], "ignored": counts[program, True]}
            for program, name in controller.names.items()
            if program in controller.programs
        ]
        connection.send_result(msg["id"], {"runs": runs, "programs": programs})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/calendar", vol.Required("entry_id"): str})
@callback
def ws_calendar(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send all of a device's runs, the oldest first, without their curves. Costs are in the currency."""
    if (controller := _controller(hass, connection, msg)) is None:
        return
    names = controller.names
    count = er.async_get(hass).async_get_entity_id(Platform.SENSOR, DOMAIN, f"{controller.entry.entry_id}_run_count")
    runs = [
        {
            "id": run.id,
            "start": run.start.isoformat(),
            "end": run.end.isoformat(),
            "energy": run.energy,
            "cost": run.cost,
            "program": names.get(run.program, run.program) if run.program else None,
            "water": run.water,
        }
        for run in controller.runs
    ]
    connection.send_result(msg["id"], {"currency": hass.config.currency, "run_count": count, "runs": runs})


def _change(connection: websocket_api.ActiveConnection, msg: dict[str, Any], change: Callable[[], None]) -> None:
    """Make the change, or tell why it can't be made."""
    try:
        change()
    except ValueError as error:
        connection.send_error(msg["id"], str(error), f"The change can't be made: {error}")
    else:
        connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/change_run",
        vol.Required("entry_id"): str,
        vol.Required("run_id"): str,
        vol.Exclusive("program", "program"): vol.Any(None, str),
        vol.Exclusive("new_program", "program"): str,
        vol.Optional("ignored"): bool,
    }
)
@websocket_api.require_admin
@callback
def ws_change_run(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Give a run a program, or ignore it."""
    if controller := _controller(hass, connection, msg):
        _change(connection, msg, lambda: controller.change_run(msg["run_id"], msg))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/remove_run", vol.Required("entry_id"): str, vol.Required("run_id"): str})
@websocket_api.require_admin
@callback
def ws_remove_run(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Remove a run."""
    if controller := _controller(hass, connection, msg):
        _change(connection, msg, lambda: controller.remove_run(msg["run_id"]))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/rename_program",
        vol.Required("entry_id"): str,
        vol.Required("program_id"): str,
        vol.Required("name"): str,
    }
)
@websocket_api.require_admin
@callback
def ws_rename_program(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change a program's name."""
    if controller := _controller(hass, connection, msg):
        _change(connection, msg, lambda: controller.rename_program(msg["program_id"], msg["name"]))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/remove_program", vol.Required("entry_id"): str, vol.Required("program_id"): str}
)
@websocket_api.require_admin
@callback
def ws_remove_program(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Remove a program, but not its runs."""
    if controller := _controller(hass, connection, msg):
        _change(connection, msg, lambda: controller.remove_program(msg["program_id"]))
