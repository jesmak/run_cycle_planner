"""Run cycle planner: follows what runs in cycles, what each run costs, and when starting the next one is cheapest."""

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.typing import ConfigType

from . import services, websocket
from .card import async_add_card_resource, async_remove_card_resource, async_serve_card
from .const import DOMAIN
from .controller import Controller
from .renames import async_follow_renames

PLATFORMS = [
    Platform.BINARY_SENSOR,
    Platform.EVENT,
    Platform.SELECT,
    Platform.SENSOR,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type PlannerConfigEntry = ConfigEntry[Controller]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the action and the websocket commands, and serve the card."""
    services.async_register(hass)
    websocket.async_register(hass)
    await async_serve_card(hass)
    async_follow_renames(hass, DOMAIN)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry) -> bool:
    """Set up a device."""
    # Once a start, not once a device, so a resource set in YAML is warned about once. Marked only once it is done,
    # so a device set up after a failure tries again.
    if not hass.data.setdefault(DOMAIN, {}).get("card_resource"):
        await async_add_card_resource(hass)
        hass.data[DOMAIN]["card_resource"] = True
    controller = Controller(hass, entry)
    await controller.async_load()
    entry.runtime_data = controller
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    # The entities a setting removed since leaves behind.
    registry = er.async_get(hass)
    current = {f"{entry.entry_id}_{key}" for key in controller.entity_keys}
    for entity in er.async_entries_for_config_entry(registry, entry.entry_id):
        if entity.unique_id not in current:
            registry.async_remove(entity.entity_id)
    await controller.async_start()
    entry.async_on_unload(entry.add_update_listener(_async_updated))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: PlannerConfigEntry) -> bool:
    """Unload a device."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await entry.runtime_data.async_stop()
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: PlannerConfigEntry) -> None:
    """Remove a device's stored runs."""
    await Controller(hass, entry).async_remove()
    # The card stays for as long as there is a device to show.
    if not hass.config_entries.async_entries(DOMAIN):
        await async_remove_card_resource(hass)
        hass.data.get(DOMAIN, {}).pop("card_resource", None)


async def _async_updated(hass: HomeAssistant, entry: PlannerConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
