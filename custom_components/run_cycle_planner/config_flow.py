"""Setting up a device and its price, each a step of its own."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_NAME
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import section
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    IconSelector,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TimeSelector,
)

from .const import (
    CONF_END_DELAY,
    CONF_END_ENTITY,
    CONF_ICON,
    CONF_OWN_STATUS,
    CONF_PLANNING,
    CONF_POWER_ENTITY,
    CONF_PRICE_ENTITY,
    CONF_PRICE_UNIT,
    CONF_PROGRAM_ENTITIES,
    CONF_RANGE_END,
    CONF_RANGE_START,
    CONF_RUNNING_ENTITY,
    CONF_RUNNING_STATES,
    CONF_SHORTEST_RUN,
    CONF_SHOWN_ENTITIES,
    CONF_THRESHOLD,
    CONF_WARNING_ENTITIES,
    CONF_WATER_ENTITY,
    DEFAULT_END_DELAY,
    DEFAULT_SHORTEST_RUN,
    DEFAULT_THRESHOLD,
    DOMAIN,
    UNIT_CURRENCY,
    UNIT_HUNDREDTHS,
)
from .prices import read_prices

# The fields in the section of what the device itself tells.
_OWN_STATUS = {
    CONF_RUNNING_ENTITY,
    CONF_RUNNING_STATES,
    CONF_PROGRAM_ENTITIES,
    CONF_END_ENTITY,
    CONF_WATER_ENTITY,
    CONF_SHOWN_ENTITIES,
    CONF_WARNING_ENTITIES,
}


def _number(low: float, high: float, unit: str) -> NumberSelector:
    return NumberSelector(NumberSelectorConfig(min=low, max=high, step="any", mode=NumberSelectorMode.BOX, unit_of_measurement=unit))


def _optional(key: str, values: Mapping[str, Any]) -> vol.Optional:
    # A suggested value rather than a default, so that a field can be emptied.
    return vol.Optional(key, description={"suggested_value": values.get(key)})


def device_schema(values: Mapping[str, Any], creating: bool) -> vol.Schema:
    """Return the device's form."""
    fields: dict[Any, Any] = {}
    if creating:
        fields[vol.Required(CONF_NAME, default=values.get(CONF_NAME, vol.UNDEFINED))] = TextSelector()
    fields |= {
        _optional(CONF_ICON, values): IconSelector(),
        vol.Required(CONF_POWER_ENTITY, default=values.get(CONF_POWER_ENTITY, vol.UNDEFINED)): EntitySelector(
            EntitySelectorConfig(domain="sensor", device_class="power")
        ),
        vol.Required(CONF_THRESHOLD, default=values.get(CONF_THRESHOLD, DEFAULT_THRESHOLD)): _number(0.1, 10000, "W"),
        vol.Required(CONF_END_DELAY, default=values.get(CONF_END_DELAY, DEFAULT_END_DELAY)): _number(0, 240, "min"),
        vol.Required(CONF_SHORTEST_RUN, default=values.get(CONF_SHORTEST_RUN, DEFAULT_SHORTEST_RUN)): _number(0, 240, "min"),
        vol.Required(CONF_PLANNING, default=values.get(CONF_PLANNING, True)): BooleanSelector(),
        vol.Required(CONF_OWN_STATUS): section(
            vol.Schema(
                {
                    _optional(CONF_RUNNING_ENTITY, values): EntitySelector(),
                    _optional(CONF_RUNNING_STATES, values): SelectSelector(
                        SelectSelectorConfig(options=[], custom_value=True, multiple=True)
                    ),
                    _optional(CONF_PROGRAM_ENTITIES, values): EntitySelector(EntitySelectorConfig(multiple=True)),
                    _optional(CONF_END_ENTITY, values): EntitySelector(EntitySelectorConfig(domain="sensor", device_class="timestamp")),
                    _optional(CONF_WATER_ENTITY, values): EntitySelector(EntitySelectorConfig(domain="sensor", device_class="water")),
                    _optional(CONF_SHOWN_ENTITIES, values): EntitySelector(EntitySelectorConfig(multiple=True)),
                    _optional(CONF_WARNING_ENTITIES, values): EntitySelector(EntitySelectorConfig(domain="binary_sensor", multiple=True)),
                }
            ),
            {"collapsed": not any(values.get(key) for key in _OWN_STATUS)},
        ),
    }
    return vol.Schema(fields)


def price_schema(values: Mapping[str, Any], planning: bool) -> vol.Schema:
    """Return the price's form, with the daily range of a device that is planned."""
    fields: dict[Any, Any] = {
        _optional(CONF_PRICE_ENTITY, values): EntitySelector(EntitySelectorConfig(domain="sensor")),
        vol.Required(CONF_PRICE_UNIT, default=values.get(CONF_PRICE_UNIT, UNIT_CURRENCY)): SelectSelector(
            SelectSelectorConfig(options=[UNIT_CURRENCY, UNIT_HUNDREDTHS], translation_key="price_unit", mode=SelectSelectorMode.LIST)
        ),
    }
    if planning:
        fields |= {_optional(CONF_RANGE_START, values): TimeSelector(), _optional(CONF_RANGE_END, values): TimeSelector()}
    return vol.Schema(fields)


def check_price(hass: HomeAssistant, values: Mapping[str, Any]) -> dict[str, str]:
    """Return the price step's errors."""
    start, end = values.get(CONF_RANGE_START), values.get(CONF_RANGE_END)
    if bool(start) != bool(end):
        return {CONF_RANGE_END if start else CONF_RANGE_START: "required"}
    if not (entity := values.get(CONF_PRICE_ENTITY)):
        return {}
    if (state := hass.states.get(entity)) is None:
        return {CONF_PRICE_ENTITY: "not_found"}
    try:
        read_prices(state.attributes)
    except (KeyError, TypeError, ValueError):
        return {CONF_PRICE_ENTITY: "unreadable_prices"}
    return {}


def _flat(user_input: Mapping[str, Any]) -> dict[str, Any]:
    values = {key: value for key, value in user_input.items() if key != CONF_OWN_STATUS}
    return values | user_input.get(CONF_OWN_STATUS, {})


class PlannerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Adds a device."""

    VERSION = 1

    def __init__(self) -> None:
        """Start with nothing filled in."""
        self._device: dict[str, Any] = {}

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> PlannerOptionsFlow:
        """Return the flow of the settings."""
        return PlannerOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the device."""
        if user_input is not None:
            self._device = _flat(user_input)
            return await self.async_step_price()
        return self.async_show_form(step_id="user", data_schema=device_schema({}, True))

    async def async_step_price(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the price and the daily range."""
        errors: dict[str, str] = {}
        if user_input is not None and not (errors := check_price(self.hass, user_input)):
            options = self._device | user_input
            return self.async_create_entry(title=options.pop(CONF_NAME), data={}, options=options)
        schema = price_schema(user_input or self._latest_price(), self._device[CONF_PLANNING])
        return self.async_show_form(step_id="price", data_schema=schema, errors=errors)

    def _latest_price(self) -> dict[str, Any]:
        """Return the price of the device added last, as the next one's is most likely the same."""
        options = next((entry.options for entry in reversed(self._async_current_entries()) if entry.options.get(CONF_PRICE_ENTITY)), {})
        return {key: options[key] for key in (CONF_PRICE_ENTITY, CONF_PRICE_UNIT) if key in options}


class PlannerOptionsFlow(OptionsFlow):
    """Changes a device's settings, one step at a time."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Offer the steps."""
        return self.async_show_menu(step_id="init", menu_options=["device", "price"])

    async def async_step_device(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Change the device."""
        schema = device_schema(self.config_entry.options, False)
        if user_input is not None:
            return self._save(schema, _flat(user_input), _OWN_STATUS)
        return self.async_show_form(step_id="device", data_schema=schema)

    async def async_step_price(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Change the price and the daily range."""
        errors: dict[str, str] = {}
        schema = price_schema(user_input or self.config_entry.options, self.config_entry.options[CONF_PLANNING])
        if user_input is not None and not (errors := check_price(self.hass, user_input)):
            return self._save(schema, user_input, set())
        return self.async_show_form(step_id="price", data_schema=schema, errors=errors)

    def _save(self, schema: vol.Schema, values: dict[str, Any], nested: set[str]) -> ConfigFlowResult:
        # A field left empty isn't in the input, so the step's old values go first.
        gone = {str(key) for key in schema.schema} | nested
        kept = {key: value for key, value in self.config_entry.options.items() if key not in gone}
        return self.async_create_entry(data={**kept, **values})
