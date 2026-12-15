"""The old runs, read from the recorder when a device is added."""

from datetime import timedelta

import pytest
from homeassistant.core import HomeAssistant
from pytest_homeassistant.common import MockConfigEntry
from pytest_homeassistant.components.recorder.common import async_wait_recording_done

from custom_components.run_cycle_planner.const import DOMAIN

from .conftest import OPTIONS


async def test_old_runs_are_found(recorder_mock, hass: HomeAssistant, freezer) -> None:
    freezer.move_to("2026-01-10T12:00:00+00:00")

    async def _record(minutes: int, power: float, price: float) -> None:
        hass.states.async_set("sensor.power", str(power), {"unit_of_measurement": "W"})
        hass.states.async_set("sensor.price", str(price))
        await async_wait_recording_done(hass)
        freezer.tick(timedelta(minutes=minutes))

    # One that was on from the start of the history, a whole one, and one still under way.
    await _record(10, 900, 10)
    await _record(20, 0, 10)
    await _record(30, 1000, 10)
    await _record(30, 1000, 20)
    await _record(30, 0, 20)
    await _record(10, 600, 20)

    entry = MockConfigEntry(domain=DOMAIN, title="Dishwasher", options=OPTIONS)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    controller = entry.runtime_data
    partial, whole = controller.runs
    assert partial.ignored
    assert not whole.ignored
    assert (len(whole.curve), whole.energy) == (60, pytest.approx(1))
    assert whole.cost == pytest.approx(0.15)
    assert controller.run and len(controller.run.curve) == 10
