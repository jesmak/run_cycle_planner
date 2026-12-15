"""A made-up dishwasher with a power sensor, and a price sensor with the prices of two days."""

from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed

from custom_components.run_cycle_planner.const import DOMAIN

OPTIONS: dict[str, Any] = {
    "power_entity": "sensor.power",
    "threshold": 30,
    "end_delay": 5,
    "shortest_run": 2,
    "planning": True,
    "price_entity": "sensor.price",
    "price_unit": "hundredths",
}
ENTITIES = [
    "binary_sensor.running",
    "event.run",
    "select.program",
    *(f"sensor.{key}" for key in ("run_count", "total_energy", "total_cost", "cheapest_start", "cheapest_cost", "cost_now", "run_end")),
]


def price_list(day: str, price: Callable[[int], float]) -> list[dict[str, Any]]:
    start = datetime.fromisoformat(f"{day}T00:00:00+02:00")
    return [{"time": (start + timedelta(hours=hour)).isoformat(), "price": price(hour)} for hour in range(24)]


class Device:
    """Plays the device and lets the time pass."""

    def __init__(self, hass: HomeAssistant, freezer: Any) -> None:
        self.hass, self.freezer = hass, freezer

    def set(self, entity_id: str, state: Any, **attributes: Any) -> None:
        self.hass.states.async_set(entity_id, str(state), attributes)

    def power(self, watts: Any) -> None:
        self.set("sensor.power", watts, unit_of_measurement="W")

    def state(self, entity: str) -> str:
        domain, key = entity.split(".")
        return self.hass.states.get(f"{domain}.dishwasher_{key}").state

    async def pass_time(self, minutes: int) -> None:
        for _ in range(minutes):
            self.freezer.tick(timedelta(minutes=1))
            async_fire_time_changed(self.hass, dt_util.utcnow())
            await self.hass.async_block_till_done()

    async def run(self, minutes: int = 60, watts: float = 1000) -> None:
        self.power(watts)
        await self.hass.async_block_till_done()
        await self.pass_time(minutes)
        self.power(0)
        await self.hass.async_block_till_done()
        await self.pass_time(6)


@pytest.fixture
async def device(hass: HomeAssistant, freezer: Any) -> Device:
    await hass.config.async_set_time_zone("Europe/Helsinki")
    # 18:00 in local time.
    freezer.move_to("2026-01-10T16:00:00+00:00")
    device = Device(hass, freezer)
    device.power(0)
    # 20 c in the day, and 5 c from two to four at night.
    night = lambda hour: 5 if hour in (2, 3) else 20  # noqa: E731
    device.set(
        "sensor.price",
        20,
        unit_of_measurement="c/kWh",
        prices_today=price_list("2026-01-10", night),
        prices_tomorrow=price_list("2026-01-11", night),
    )
    return device


@pytest.fixture
def setup(hass: HomeAssistant, device: Device) -> Callable[..., Any]:
    async def _setup(**changes: Any) -> MockConfigEntry:
        options = {key: value for key, value in {**OPTIONS, **changes}.items() if value is not None}
        entry = MockConfigEntry(domain=DOMAIN, title="Dishwasher", options=options)
        entry.add_to_hass(hass)
        # Entity IDs by key, so that they don't change with the texts. What isn't made is removed at setup.
        for entity_id in ENTITIES:
            domain, key = entity_id.split(".")
            er.async_get(hass).async_get_or_create(
                domain, DOMAIN, f"{entry.entry_id}_{key}", suggested_object_id=f"dishwasher_{key}", config_entry=entry
            )
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        return entry

    return _setup


@pytest.fixture
def entry() -> MockConfigEntry:
    """A device without a price."""
    options = {key: value for key, value in OPTIONS.items() if not key.startswith("price")}
    return MockConfigEntry(domain=DOMAIN, title="Dishwasher", options=options)
