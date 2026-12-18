"""Adding a device and changing its settings."""

import json
from pathlib import Path

from homeassistant.config_entries import SOURCE_USER
from homeassistant.data_entry_flow import FlowResultType

from custom_components.run_cycle_planner.const import DOMAIN

DEVICE = {"power_entity": "sensor.power", "threshold": 30, "end_delay": 5, "shortest_run": 2, "planning": True, "own_status": {}}


async def test_a_device_is_added(hass, device) -> None:
    flow = hass.config_entries.flow
    result = await flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await flow.async_configure(result["flow_id"], {"name": "Dishwasher", **DEVICE})
    assert result["step_id"] == "price"
    price = {"price_entity": "sensor.price", "price_unit": "hundredths"}
    result = await flow.async_configure(result["flow_id"], {**price, "range_start": "08:00:00"})
    assert result["errors"] == {"range_end": "required"}
    device.set("sensor.broken", 1, prices_today=[{"nothing": 1}])
    result = await flow.async_configure(result["flow_id"], {**price, "price_entity": "sensor.broken"})
    assert result["errors"] == {"price_entity": "unreadable_prices"}
    result = await flow.async_configure(result["flow_id"], price)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Dishwasher"
    assert result["options"] == {key: value for key, value in DEVICE.items() if key != "own_status"} | price


async def test_a_step_is_changed_alone_and_a_field_emptied(hass, device, setup) -> None:
    entry = await setup(running_entity="binary_sensor.on", water_entity="sensor.water", range_start="08:00:00", range_end="16:00:00")
    flow = hass.config_entries.options
    result = await flow.async_init(entry.entry_id)
    result = await flow.async_configure(result["flow_id"], {"next_step_id": "device"})
    await flow.async_configure(result["flow_id"], {**DEVICE, "threshold": 12})
    await hass.async_block_till_done()
    assert entry.options["threshold"] == 12
    assert not {"running_entity", "water_entity"} & set(entry.options)
    assert entry.options["range_start"] == "08:00:00"


def test_languages_have_the_same_texts() -> None:
    def keys(value, path=""):
        return {found for key, inner in value.items() for found in keys(inner, f"{path}.{key}")} if isinstance(value, dict) else {path}

    folder = Path(__file__).parent.parent / "custom_components" / DOMAIN / "translations"
    english, finnish = (json.loads((folder / f"{language}.json").read_text()) for language in ("en", "fi"))
    assert keys(english) == keys(finnish)
