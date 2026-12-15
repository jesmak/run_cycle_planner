"""What the planner's entities have in common."""

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .controller import Controller


class PlannerEntity(Entity):
    """An entity of a device."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, controller: Controller, key: str) -> None:
        """Name the entity by its key."""
        entry = controller.entry
        self._controller = controller
        controller.entity_keys.add(key)
        self._attr_translation_key = key
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, entry.entry_id)}, name=entry.title, entry_type=DeviceEntryType.SERVICE)

    async def async_added_to_hass(self) -> None:
        """Follow the controller."""
        self.async_on_remove(self._controller.add_listener(self._updated))

    @callback
    def _updated(self) -> None:
        self.async_write_ha_state()
