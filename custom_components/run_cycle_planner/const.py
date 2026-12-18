"""Names shared by the planner's parts."""

from datetime import timedelta

DOMAIN = "run_cycle_planner"

CONF_ICON = "icon"
CONF_POWER_ENTITY = "power_entity"
CONF_THRESHOLD = "threshold"
CONF_END_DELAY = "end_delay"
CONF_SHORTEST_RUN = "shortest_run"
CONF_OWN_STATUS = "own_status"
CONF_RUNNING_ENTITY = "running_entity"
CONF_RUNNING_STATES = "running_states"
CONF_PROGRAM_ENTITIES = "program_entities"
CONF_END_ENTITY = "end_entity"
CONF_WATER_ENTITY = "water_entity"
CONF_SHOWN_ENTITIES = "shown_entities"
CONF_WARNING_ENTITIES = "warning_entities"
CONF_PLANNING = "planning"
CONF_PRICE_ENTITY = "price_entity"
CONF_PRICE_UNIT = "price_unit"
CONF_RANGE_START = "range_start"
CONF_RANGE_END = "range_end"

UNIT_CURRENCY = "currency"
UNIT_HUNDREDTHS = "hundredths"

DEFAULT_THRESHOLD = 10
DEFAULT_END_DELAY = 5
DEFAULT_SHORTEST_RUN = 2

# How far back setup reads the old runs. The recorder keeps ten days unless told otherwise.
HISTORY = timedelta(days=30)

# The runs that keep their curves, and the runs of a program that its curve is the average of.
CURVES_KEPT = 200
AVERAGED = 5
