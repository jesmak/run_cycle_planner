"""Whether the device runs."""

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PlannerConfigEntry
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    """Add the sensor."""
    async_add_entities([RunningSensor(entry.runtime_data, "running")])


class RunningSensor(PlannerEntity, BinarySensorEntity):
    """On from a run's start to its end."""

    _attr_device_class = BinarySensorDeviceClass.RUNNING

    @property
    def is_on(self) -> bool:
        """Return whether a run is under way."""
        return self._controller.run is not None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the run under way, for cards that show how far it has got."""
        controller = self._controller
        if not (run := controller.run):
            return {}
        return {"program": controller.name_of(run.program), "start": run.start, "end": controller.run_end}
