"""A run's start and end for automations."""

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PlannerConfigEntry
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    """Add the event entity."""
    async_add_entities([RunEvent(entry.runtime_data, "run")])


class RunEvent(PlannerEntity, EventEntity):
    """A run that started or finished, with its program, and once finished its energy and cost."""

    _attr_event_types = ["started", "finished"]

    async def async_added_to_hass(self) -> None:
        """Take the controller's events."""
        self._controller.set_event_listener(self._happened)

    @callback
    def _happened(self, event: str, data: dict[str, Any]) -> None:
        self._trigger_event(event, data)
        self.async_write_ha_state()
