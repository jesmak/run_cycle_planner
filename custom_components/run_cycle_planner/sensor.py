"""What the runs have come to, and when to start the next one."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorEntityDescription, SensorStateClass
from homeassistant.const import UnitOfEnergy
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PlannerConfigEntry
from .const import CONF_PRICE_ENTITY
from .controller import Controller
from .entity import PlannerEntity


@dataclass(frozen=True, kw_only=True)
class PlannerSensorDescription(SensorEntityDescription):
    """A sensor and where its value comes from."""

    value: Callable[[Controller], float | datetime | None]
    # Whether the sensor is only for a device that has a price, and whether only for one that is planned.
    priced: bool = False
    planned: bool = False


def _in_currency(controller: Controller, amount: float | None) -> float | None:
    return None if amount is None else round(amount * controller.price_scale, 4)


SENSORS = (
    PlannerSensorDescription(key="run_count", state_class=SensorStateClass.TOTAL_INCREASING, value=lambda c: c.totals["count"]),
    PlannerSensorDescription(
        key="total_energy",
        device_class=SensorDeviceClass.ENERGY,
        state_class=SensorStateClass.TOTAL_INCREASING,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=1,
        value=lambda c: round(c.totals["energy"], 3),
    ),
    # A price can be negative, so the cost doesn't only grow.
    PlannerSensorDescription(
        key="total_cost",
        device_class=SensorDeviceClass.MONETARY,
        state_class=SensorStateClass.TOTAL,
        suggested_display_precision=2,
        priced=True,
        value=lambda c: round(c.totals["cost"], 4),
    ),
    PlannerSensorDescription(
        key="cheapest_start", device_class=SensorDeviceClass.TIMESTAMP, priced=True, planned=True, value=lambda c: c.plan.start
    ),
    PlannerSensorDescription(
        key="cheapest_cost",
        device_class=SensorDeviceClass.MONETARY,
        suggested_display_precision=2,
        priced=True,
        planned=True,
        value=lambda c: _in_currency(c, c.plan.cost),
    ),
    PlannerSensorDescription(
        key="cost_now",
        device_class=SensorDeviceClass.MONETARY,
        suggested_display_precision=2,
        priced=True,
        planned=True,
        value=lambda c: _in_currency(c, c.cost_now),
    ),
    PlannerSensorDescription(key="run_end", device_class=SensorDeviceClass.TIMESTAMP, planned=True, value=lambda c: c.run_end),
)


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    """Add the sensors."""
    controller = entry.runtime_data
    priced = bool(entry.options.get(CONF_PRICE_ENTITY))
    async_add_entities(
        PlannerSensor(controller, description)
        for description in SENSORS
        if (priced or not description.priced) and (controller.planning or not description.planned)
    )


class PlannerSensor(PlannerEntity, SensorEntity):
    """One of the device's figures."""

    entity_description: PlannerSensorDescription

    def __init__(self, controller: Controller, description: PlannerSensorDescription) -> None:
        """Take what it shows."""
        super().__init__(controller, description.key)
        self.entity_description = description
        if description.device_class is SensorDeviceClass.MONETARY:
            self._attr_native_unit_of_measurement = controller.hass.config.currency

    @property
    def native_value(self) -> float | datetime | None:
        """Return the figure."""
        return self.entity_description.value(self._controller)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Return why there is no cheapest start."""
        if self.entity_description.key != "cheapest_start":
            return None
        return {"problem": self._controller.plan.problem}
