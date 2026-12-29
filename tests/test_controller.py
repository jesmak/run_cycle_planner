"""A device followed in Home Assistant: its entities, its programs and what the card changes."""

from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from homeassistant.const import EVENT_HOMEASSISTANT_FINAL_WRITE, EVENT_HOMEASSISTANT_STOP
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.run_cycle_planner.const import CURVES_KEPT, DOMAIN
from custom_components.run_cycle_planner.runs import Run

from .conftest import Device, price_list

NAMED = {"new_program": "Normal"}


async def test_a_run_from_start_to_finish(hass: HomeAssistant, device: Device, setup) -> None:
    await setup()
    events: list[dict[str, Any]] = []

    @callback
    def _listen(event: Any) -> None:
        if event.data["entity_id"] == "event.dishwasher_run" and event.data["new_state"].state != "unknown":
            events.append(event.data["new_state"].attributes)

    hass.bus.async_listen("state_changed", _listen)
    device.power(1000)
    await device.pass_time(1)
    assert device.state("binary_sensor.running") == "off"
    await device.pass_time(1)
    assert device.state("binary_sensor.running") == "on"
    await device.pass_time(58)
    device.power(0)
    await device.pass_time(4)
    assert device.state("binary_sensor.running") == "on"
    await device.pass_time(1)
    assert device.state("binary_sensor.running") == "off"
    assert device.state("sensor.run_count") == "1"
    assert float(device.state("sensor.total_energy")) == pytest.approx(1)
    assert float(device.state("sensor.total_cost")) == pytest.approx(0.2)
    assert [event["event_type"] for event in events] == ["started", "finished"]
    assert events[1]["energy"] == pytest.approx(1)
    assert events[1]["cost"] == pytest.approx(0.2)
    assert events[1]["program"] is None


async def test_naming_a_run_makes_a_program_to_plan(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    assert device.state("sensor.cheapest_start") == "unknown"
    assert hass.states.get("sensor.dishwasher_cheapest_start").attributes["problem"] == "no_program"

    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    assert device.state("select.program") == "Normal"
    assert dt_util.parse_datetime(device.state("sensor.cheapest_start")) == dt_util.parse_datetime("2026-01-11T02:00:00+02:00")
    assert float(device.state("sensor.cheapest_cost")) == pytest.approx(0.05)
    assert float(device.state("sensor.cost_now")) == pytest.approx(0.2)


async def test_the_program_to_plan_is_not_the_run_under_ways(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    # Nothing like the program, so it isn't guessed.
    device.power(300)
    await device.pass_time(10)
    assert controller.run.program is None
    assert device.state("sensor.run_end") == "unknown"
    await hass.services.async_call("select", "select_option", {"entity_id": "select.dishwasher_program", "option": "Normal"}, blocking=True)
    assert controller.run.program is None
    assert device.state("sensor.run_end") == "unknown"
    device.power(0)
    await device.pass_time(6)
    assert controller.runs[1].program is None


async def test_an_ignored_run_is_out_of_the_curve_but_in_the_totals(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    await device.run(minutes=20)
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    program = controller.runs[0].program
    controller.change_run(controller.runs[1].id, {"program": program})
    assert len(controller.curve_of(program)) == 40
    controller.change_run(controller.runs[1].id, {"ignored": True})
    assert len(controller.curve_of(program)) == 60
    assert device.state("sensor.run_count") == "2"
    controller.change_run(controller.runs[1].id, {"ignored": False})
    assert len(controller.curve_of(program)) == 40


async def test_a_finished_run_like_a_program_gets_it(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    normal = controller.runs[0].program
    device.power(1000)
    await device.pass_time(57)
    assert controller.run.program is None
    device.power(0)
    await device.pass_time(6)
    await device.run(40)
    assert [run.program for run in controller.runs] == [normal, normal, None]


async def test_a_guess_tells_the_end_but_is_not_given_to_the_run(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    normal = controller.runs[0].program
    device.power(1000)
    await device.pass_time(10)
    assert (controller.guessed, controller.run.program) == (normal, None)
    running = hass.states.get("binary_sensor.dishwasher_running").attributes
    assert running["program"] is None
    assert running["end"] == controller.run.start + timedelta(minutes=60)
    # It no longer draws what the program does.
    device.power(100)
    await device.pass_time(10)
    assert controller.guessed is None
    device.power(0)
    await device.pass_time(6)
    assert (controller.guessed, controller.runs[1].program) == (None, None)


async def test_a_guess_needs_the_start_and_leaves_ignored_runs_out(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    await device.run(20)
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    device.power(1000)
    await device.pass_time(10)
    # The unnamed run has begun the same.
    assert controller.guessed is None
    controller.change_run(controller.runs[1].id, {"ignored": True})
    await device.pass_time(1)
    assert controller.guessed == controller.runs[0].program
    device.power("unavailable")
    await device.pass_time(10)
    device.power(1000)
    await device.pass_time(10)
    assert controller.run.partial
    assert controller.guessed is None


async def test_a_run_cut_by_missing_readings_is_not_recognized(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    device.power(1000)
    await device.pass_time(60)
    device.power("unavailable")
    await device.pass_time(20)
    assert len(controller.runs[1].curve) == pytest.approx(60, abs=2)
    assert (controller.runs[1].ignored, controller.runs[1].program) == (True, None)


async def test_a_device_that_tells_its_program_is_not_guessed(hass: HomeAssistant, device: Device, setup) -> None:
    device.set("sensor.program", "unknown")
    entry = await setup(program_entities=["sensor.program"])
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    device.power(1000)
    await device.pass_time(60)
    assert controller.guessed is None
    device.power(0)
    await device.pass_time(6)
    assert controller.runs[1].program is None


async def test_a_run_that_ended_during_a_restart_is_recognized(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    device.power(1000)
    await device.pass_time(60)
    device.power(0)
    await device.pass_time(2)
    assert await hass.config_entries.async_unload(entry.entry_id)
    device.freezer.tick(timedelta(minutes=10))
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    first, second = entry.runtime_data.runs
    assert (second.ignored, second.program) == (False, first.program)


async def test_a_name_is_used_once_and_a_program_without_runs_goes(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    await device.run()
    controller = entry.runtime_data
    first, second = (run.id for run in controller.runs)
    controller.change_run(first, NAMED)
    with pytest.raises(ValueError, match="name_in_use"):
        controller.change_run(second, {"new_program": " Normal "})
    controller.change_run(second, {"new_program": "Eco"})
    with pytest.raises(ValueError, match="name_in_use"):
        controller.rename_program(controller.runs[1].program, "Normal")
    controller.change_run(second, {"program": controller.runs[0].program})
    assert list(controller.programs.values()) == ["Normal"]


async def test_an_old_runs_curve_is_kept_while_its_program_needs_it(hass: HomeAssistant, device: Device, setup) -> None:
    controller = (await setup()).runtime_data
    start = datetime(2025, 1, 1, 12, tzinfo=UTC)
    controller.programs = {"wool": "Wool", "eco": "Eco"}
    controller.runs = [
        Run(str(day), start + timedelta(days=day), start + timedelta(days=day, hours=1), 1.0, 0.1, program, curve=[16.7] * 60)
        for day, program in enumerate(["wool", None, *["eco"] * CURVES_KEPT])
    ]
    controller.change_run(controller.runs[-1].id, {"ignored": True})
    assert [bool(run.curve) for run in controller.runs[:3]] == [True, False, True]
    assert set(controller.plannable) == {"wool", "eco"}


async def test_a_removed_program_leaves_its_runs_unnamed(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    await device.run()
    controller = entry.runtime_data
    controller.change_run(controller.runs[0].id, NAMED)
    controller.change_run(controller.runs[1].id, {"new_program": "Eco"})
    normal, eco = (run.program for run in controller.runs)
    controller.choose(normal)
    device.power(1000)
    await device.pass_time(3)
    controller.choose(normal)
    controller.remove_program(normal)
    assert [run.program for run in controller.runs] == [None, eco]
    assert controller.run.program is None
    assert (controller.chosen, list(controller.programs)) == (eco, [eco])
    with pytest.raises(ValueError, match="not_found"):
        controller.remove_program(normal)


async def test_a_removed_run_stays_in_the_totals_and_takes_its_last_program_along(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    await device.run()
    controller = entry.runtime_data
    first, second = controller.runs
    controller.change_run(first.id, NAMED)
    controller.change_run(second.id, {"program": first.program})
    totals = dict(controller.totals)
    controller.remove_run(second.id)
    assert (controller.runs, controller.totals, list(controller.programs)) == ([first], totals, [first.program])
    controller.remove_run(first.id)
    assert (controller.runs, controller.programs, controller.chosen) == ([], {}, None)
    with pytest.raises(ValueError, match="not_found"):
        controller.remove_run(first.id)


async def test_the_device_tells_its_program(hass: HomeAssistant, device: Device, setup) -> None:
    device.set("sensor.program", "cotton")
    device.set("sensor.temperature", "unknown")
    entry = await setup(program_entities=["sensor.program", "sensor.temperature"])
    controller = entry.runtime_data
    device.power(1000)
    await device.pass_time(3)
    assert controller.run.program is None
    device.set("sensor.temperature", "40")
    await device.pass_time(57)
    device.power(0)
    await device.pass_time(6)
    assert controller.runs[0].program == "cotton · 40"
    device.set("sensor.temperature", "60")
    await device.run()
    assert device.state("select.program") == "cotton · 40"
    device.set("sensor.temperature", "40")
    await device.pass_time(1)
    device.set("sensor.temperature", "60")
    await device.pass_time(1)
    assert device.state("select.program") == "cotton · 60"
    # A choice by hand stays until the device is set to something else.
    controller.choose("cotton · 40")
    device.power(1)
    await device.pass_time(1)
    assert device.state("select.program") == "cotton · 40"
    assert await hass.config_entries.async_reload(entry.entry_id)
    await device.pass_time(1)
    assert device.state("select.program") == "cotton · 40"


async def test_an_idle_devices_readings_write_nothing(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    told: list[None] = []
    entry.runtime_data.add_listener(lambda: told.append(None))
    for watts in (0.5, 1.2, 0.8):
        device.power(watts)
        await hass.async_block_till_done()
    assert told == []
    device.power(1000)
    await hass.async_block_till_done()
    await device.pass_time(2)
    told.clear()
    device.power(1100)
    await hass.async_block_till_done()
    assert len(told) == 1


async def test_what_the_history_gave_is_saved_at_once(hass: HomeAssistant, device: Device, setup, hass_storage) -> None:
    entry = await setup()
    await device.pass_time(1)
    # Without it, every start would read the recorder's history again until a run ended.
    assert hass_storage[f"{DOMAIN}.{entry.entry_id}"]["data"]["runs"] == []


async def test_a_run_under_way_is_saved_for_a_crash(hass: HomeAssistant, device: Device, setup, hass_storage) -> None:
    entry = await setup()
    for minute in range(1, 19):
        device.power(1000 + minute)
        await device.pass_time(1)
        # Saved at least every five minutes, with a minute for the save itself.
        if minute >= 7:
            assert len(hass_storage[f"{DOMAIN}.{entry.entry_id}"]["data"]["run"]["curve"]) >= minute - 6


async def test_a_run_under_way_is_saved_as_home_assistant_stops(hass: HomeAssistant, device: Device, setup, hass_storage) -> None:
    entry = await setup()
    device.power(2000)
    await device.pass_time(8)
    device.power(10)
    await device.pass_time(3)
    run = entry.runtime_data.detector.as_dict()
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STOP)
    await hass.async_block_till_done()
    hass.bus.async_fire(EVENT_HOMEASSISTANT_FINAL_WRITE)
    await hass.async_block_till_done()
    assert hass_storage[f"{DOMAIN}.{entry.entry_id}"]["data"]["run"] == run


async def test_the_runs_and_a_run_under_way_outlive_a_reload(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    device.power(1000)
    await device.pass_time(10)
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert device.state("binary_sensor.running") == "on"
    assert device.state("select.program") == "Normal"
    await device.pass_time(10)
    device.power(0)
    await device.pass_time(6)
    runs = entry.runtime_data.runs
    assert [round(run.energy, 2) for run in runs] == [1, 0.33]
    assert len(runs[1].curve) == 20


async def test_a_device_only_followed(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup(planning=False, price_entity=None)
    await device.run()
    assert device.state("sensor.run_count") == "1"
    assert entry.runtime_data.runs[0].curve is None
    kept = {entity.unique_id.split("_", 1)[1] for entity in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)}
    assert kept == {"running", "run", "run_count", "total_energy"}


async def test_prices_stay_while_their_sensor_is_away(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    start = device.state("sensor.cheapest_start")
    device.set("sensor.price", "unavailable")
    await device.pass_time(20)
    assert device.state("sensor.cheapest_start") == start


async def test_a_start_now_moves_with_the_five_minute_steps(hass: HomeAssistant, device: Device, setup) -> None:
    flat = lambda hour: 20  # noqa: E731
    device.set("sensor.price", 20, prices_today=price_list("2026-01-10", flat), prices_tomorrow=price_list("2026-01-11", flat))
    entry = await setup()
    await device.run()
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    assert dt_util.parse_datetime(device.state("sensor.cheapest_start")) == dt_util.parse_datetime("2026-01-10T19:06:00+02:00")
    await device.pass_time(3)
    assert dt_util.parse_datetime(device.state("sensor.cheapest_start")) == dt_util.parse_datetime("2026-01-10T19:06:00+02:00")
    await device.pass_time(1)
    assert dt_util.parse_datetime(device.state("sensor.cheapest_start")) == dt_util.parse_datetime("2026-01-10T19:10:00+02:00")


async def test_the_start_is_looked_for_in_the_usual_time(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup(range_start="03:30:00", range_end="06:00:00")
    await device.run()
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    assert dt_util.parse_datetime(device.state("sensor.cheapest_start")) == dt_util.parse_datetime("2026-01-11T03:30:00+02:00")


async def test_the_action(hass: HomeAssistant, device: Device, setup) -> None:
    entry = await setup()
    await device.run()

    async def _find(**data: Any) -> dict[str, Any]:
        data = {"config_entry_id": entry.entry_id, **data}
        return await hass.services.async_call(DOMAIN, "find_cheapest_start", data, blocking=True, return_response=True)

    with pytest.raises(ServiceValidationError) as error:
        await _find()
    assert error.value.translation_key == "no_program"
    entry.runtime_data.change_run(entry.runtime_data.runs[0].id, NAMED)
    answer = await _find(program="normal", earliest="03:30", ready_by="07:00")
    assert (answer["start"], answer["end"]) == ("2026-01-11T03:30:00+02:00", "2026-01-11T04:30:00+02:00")
    assert answer["cost"] == pytest.approx(0.125)
    assert answer["cost_now"] == pytest.approx(0.2)
    with pytest.raises(ServiceValidationError) as error:
        await _find(program="Eco")
    assert error.value.translation_key == "unknown_program"
    with pytest.raises(ServiceValidationError) as error:
        await _find(ready_by="19:30")
    assert error.value.translation_key == "too_short"


async def test_the_card_reads_and_changes(hass: HomeAssistant, device: Device, setup, hass_ws_client, hass_access_token) -> None:
    entry = await setup()
    # A token lasts half an hour and the run takes longer, so the client gets a new one.
    login = hass.auth.async_validate_access_token(hass_access_token)
    await device.run()
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(login))

    async def _send(command: str, **data: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **data})
        return await client.receive_json()

    assert (await _send("devices"))["result"] == [{"entry_id": entry.entry_id, "name": "Dishwasher", "icon": None}]
    runs = (await _send("runs", entry_id=entry.entry_id))["result"]["runs"]
    await _send("change_run", entry_id=entry.entry_id, run_id=runs[0]["id"], new_program="Normal")
    data = (await _send("device", entry_id=entry.entry_id))["result"]
    assert [program["name"] for program in data["programs"]] == ["Normal"]
    assert len(data["programs"][0]["curve"]) == 60
    assert data["run"] is None
    assert data["entities"]["program"] == "select.dishwasher_program"
    assert data["power"] == entry.options["power_entity"]
    assert data["runs_ignored"] is False
    for ignored in (True, False):
        await _send("change_run", entry_id=entry.entry_id, run_id=runs[0]["id"], ignored=ignored)
        ignoring = (await _send("device", entry_id=entry.entry_id))["result"]
        assert (ignoring["runs_ignored"], ignoring["programs"] == []) == (ignored, ignored)
        program = (await _send("runs", entry_id=entry.entry_id))["result"]["programs"][0]
        assert (program["runs"], program["ignored"]) == ((0, 1) if ignored else (1, 0))
    answer = await _send("rename_program", entry_id=entry.entry_id, program_id=data["program"], name=" ")
    assert answer["error"]["code"] == "no_name"
    assert (await _send("remove_program", entry_id=entry.entry_id, program_id=data["program"]))["success"]
    assert (await _send("device", entry_id=entry.entry_id))["result"]["programs"] == []
    assert (await _send("remove_run", entry_id=entry.entry_id, run_id=runs[0]["id"]))["success"]
    assert (await _send("runs", entry_id=entry.entry_id))["result"] == {"runs": [], "programs": []}
    assert (await _send("device", entry_id="nothing"))["error"]["code"] == "not_found"


async def test_the_calendar_has_every_run_of_a_device(hass: HomeAssistant, device: Device, setup, hass_ws_client) -> None:
    entry = await setup(planning=False)
    controller = entry.runtime_data
    start = datetime(2025, 1, 1, 12, tzinfo=UTC)
    controller.programs["eco"] = "Eco 50"
    controller.runs = [
        Run(str(day), start + timedelta(days=day), start + timedelta(days=day, hours=1), 1.0, 0.1, "eco" if day else None, curve=[1.0])
        for day in range(CURVES_KEPT + 1)
    ]
    client = await hass_ws_client(hass)

    async def _send(command: str, **data: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **data})
        return (await client.receive_json())["result"]

    # A device that isn't planned is in the calendar only.
    assert await _send("devices") == []
    assert [found["name"] for found in await _send("devices", unplanned=True)] == ["Dishwasher"]
    calendar = await _send("calendar", entry_id=entry.entry_id)
    assert (calendar["currency"], calendar["run_count"]) == (hass.config.currency, "sensor.dishwasher_run_count")
    assert len(calendar["runs"]) == CURVES_KEPT + 1
    assert calendar["runs"][0] == {
        "id": "0",
        "start": "2025-01-01T12:00:00+00:00",
        "end": "2025-01-01T13:00:00+00:00",
        "energy": 1.0,
        "cost": 0.1,
        "program": None,
        "water": None,
    }
    assert calendar["runs"][1]["program"] == "Eco 50"


async def test_only_an_admin_changes_runs_and_programs(hass: HomeAssistant, device: Device, setup, hass_ws_client) -> None:
    entry = await setup()
    await device.run()
    user = await hass.auth.async_create_user("Guest", group_ids=["system-users"])
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))

    async def _send(command: str, **data: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", "entry_id": entry.entry_id, **data})
        return await client.receive_json()

    runs = (await _send("runs"))["result"]["runs"]
    for command, data in (
        ("change_run", {"run_id": runs[0]["id"], "new_program": "Normal"}),
        ("remove_run", {"run_id": runs[0]["id"]}),
        ("rename_program", {"program_id": "any", "name": "Eco"}),
        ("remove_program", {"program_id": "any"}),
    ):
        assert (await _send(command, **data))["error"]["code"] == "unauthorized"
    assert (await _send("device"))["result"]["programs"] == []


async def test_a_code_the_device_reports_is_shown_translated(hass: HomeAssistant, device: Device, setup, monkeypatch) -> None:
    registry = er.async_get(hass)
    cycle = registry.async_get_or_create("select", "washer", "cycle", suggested_object_id="cycle", translation_key="cycle").entity_id
    texts = {f"component.washer.entity.select.cycle.state.{code}": name for code, name in {"2b": "AI wash", "8c": "AI wash"}.items()}
    monkeypatch.setattr("homeassistant.helpers.translation.async_get_cached_translations", lambda *_: texts)
    device.set(cycle, "2b")
    device.set("sensor.temperature", "40")
    entry = await setup(program_entities=[cycle, "sensor.temperature"])
    controller = entry.runtime_data
    device.power(1000)
    await device.pass_time(3)
    assert controller.name_of(controller.run.program) == "AI wash · 40"
    device.power(0)
    await device.pass_time(6)
    assert controller.runs[0].program == "2b · 40"
    assert device.state("select.program") == "AI wash · 40"
    # Another code with the same name is told apart by the code.
    device.set(cycle, "8c")
    await device.run()
    assert set(controller.plannable.values()) == {"AI wash · 40 (2b · 40)", "AI wash · 40 (8c · 40)"}
    controller.rename_program("8c · 40", "Cold")
    assert set(controller.plannable.values()) == {"AI wash · 40", "Cold"}
    with pytest.raises(ValueError, match="name_in_use"):
        controller.rename_program("8c · 40", "ai WASH · 40")


async def test_the_end_is_the_devices_own_when_it_tells_one(hass: HomeAssistant, device: Device, setup) -> None:
    # What is left of the last run's is not this one's.
    device.set("sensor.ready", "2026-01-10T15:00:00+00:00")
    entry = await setup(end_entity="sensor.ready", water_entity="sensor.water")
    device.set("sensor.water", 1, unit_of_measurement="m³")
    device.power(1000)
    await device.pass_time(3)
    assert (entry.runtime_data.reported_end, device.state("sensor.run_end")) == (None, "unknown")
    assert "start" in hass.states.get("binary_sensor.dishwasher_running").attributes
    device.set("sensor.ready", "2026-01-10T17:30:00+00:00")
    device.set("sensor.water", 1.045, unit_of_measurement="m³")
    await hass.async_block_till_done()
    assert device.state("sensor.run_end") == "2026-01-10T17:30:00+00:00"
    # A time far beyond any run is no end.
    device.set("sensor.ready", "2027-01-10T17:30:00+00:00")
    await hass.async_block_till_done()
    assert entry.runtime_data.reported_end is None
    device.set("sensor.ready", "2026-01-10T17:30:00+00:00")
    await hass.async_block_till_done()
    running = hass.states.get("binary_sensor.dishwasher_running").attributes
    assert (running["program"], running["start"], running["end"]) == (None, entry.runtime_data.run.start, entry.runtime_data.run_end)
    device.power(0)
    await device.pass_time(6)
    assert "start" not in hass.states.get("binary_sensor.dishwasher_running").attributes
    assert hass.states.get("event.dishwasher_run").attributes["water"] == 45


async def test_a_meter_removed_during_a_run_leaves_it_without_water(hass: HomeAssistant, device: Device, setup) -> None:
    device.set("sensor.water", 100, unit_of_measurement="L")
    entry = await setup(water_entity="sensor.water")
    device.power(1000)
    await device.pass_time(5)
    device.set("sensor.water", 110, unit_of_measurement="L")
    await hass.async_block_till_done()
    assert entry.runtime_data.run.water == 10
    hass.config_entries.async_update_entry(entry, options={key: value for key, value in entry.options.items() if key != "water_entity"})
    await hass.async_block_till_done()
    await device.pass_time(5)
    device.power(0)
    await device.pass_time(6)
    assert [run.water for run in entry.runtime_data.runs] == [None]


async def test_renamed_entities_are_followed(hass: HomeAssistant, device: Device, setup) -> None:
    registry = er.async_get(hass)
    # Out of the way for a moment, as an ID with a state isn't given to a new entity.
    hass.states.async_remove("sensor.power")
    registry.async_get_or_create("sensor", "test", "power", suggested_object_id="power")
    device.power(0)
    registry.async_get_or_create("select", "test", "cycle", suggested_object_id="cycle")
    entry = await setup(program_entities=["select.cycle", "select.spin"])
    device.power(1000)
    await device.pass_time(10)

    registry.async_update_entity("select.cycle", new_entity_id="select.renamed_cycle")
    registry.async_update_entity("sensor.power", new_entity_id="sensor.renamed_power")
    hass.states.async_remove("sensor.power")
    device.set("sensor.renamed_power", 1000, unit_of_measurement="W")
    await hass.async_block_till_done()
    assert entry.options["program_entities"] == ["select.renamed_cycle", "select.spin"]
    assert device.state("binary_sensor.running") == "on"
    await device.pass_time(50)
    device.set("sensor.renamed_power", 0, unit_of_measurement="W")
    await device.pass_time(6)
    assert device.state("sensor.run_count") == "1"
    assert float(device.state("sensor.total_energy")) == pytest.approx(1, abs=0.02)
