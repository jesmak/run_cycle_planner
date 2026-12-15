"""The program that is planned."""

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import PlannerConfigEntry
from .entity import PlannerEntity


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    """Add the select for a device that is planned."""
    if entry.runtime_data.planning:
        async_add_entities([ProgramSelect(entry.runtime_data, "program")])


class ProgramSelect(PlannerEntity, SelectEntity):
    """The programs that have a curve. Choosing one during a run gives it to the run too."""

    @property
    def options(self) -> list[str]:
        """Return the programs' names, each of which is in use once."""
        return list(self._controller.plannable.values())

    @property
    def current_option(self) -> str | None:
        """Return the chosen program's name."""
        return self._controller.name_of(self._controller.chosen)

    async def async_select_option(self, option: str) -> None:
        """Choose another."""
        self._controller.choose(next(program for program, name in self._controller.plannable.items() if name == option))
