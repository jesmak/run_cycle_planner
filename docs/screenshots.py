"""Writes docs/screenshots.json, the plan for the README's screenshots (see hass-screenshots).

A March evening at 19:10 with the next day's prices out, dear until the night. The dishwasher and the dryer of a made-up
home wait for the night, and in the other shots the washing machine runs. The calendar has their runs of a bit over a
year. Run it after changing the data, then shoot:
python3 docs/screenshots.py && npm run shoot -- <this repo> in hass-screenshots.
"""

import json
import random
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

random.seed(20270311)
LOCAL = timezone(timedelta(hours=2))
CLOCK = datetime(2027, 3, 11, 19, 10, tzinfo=LOCAL)
MIDNIGHT = CLOCK.replace(hour=0, minute=0)
QUARTER = timedelta(minutes=15)
DOMAIN = "run_cycle_planner"

# The price in c/kWh at hours from the day's midnight, with straight lines between them.
PRICES = [(0, 8), (4, 6), (8, 19), (11, 13), (14, 11), (18, 26), (20, 23), (22, 14), (25, 7), (28, 5), (30, 9), (32, 22), (35, 15)]
PRICES += [(38, 11), (42, 24), (44, 20), (48, 9)]

# A program's phases as minutes and watts.
ECO = [(8, 60), (22, 1900), (45, 70), (20, 1850), (30, 45), (25, 12)]
QUICK = [(5, 60), (14, 2000), (12, 70), (12, 1950), (7, 40)]
COTTON = [(6, 90), (28, 2050), (45, 140), (12, 320), (14, 110), (10, 480)]
SPORT = [(5, 90), (12, 1900), (22, 120), (6, 420)]
DRY = [(4, 400), (35, 760), (3, 260), (40, 720), (12, 310), (8, 180)]


def iso(moment: datetime) -> str:
    """Return a moment as the integration sends it."""
    return moment.astimezone(UTC).isoformat()


def curve(phases: list[tuple[int, int]], noise: float = 0.04) -> list[float]:
    """Return the energy of each minute in watt-hours."""
    return [round(watts / 60 * random.uniform(1 - noise, 1 + noise), 3) for minutes, watts in phases for _ in range(minutes)]


def price(hours: float) -> float:
    """Return the price at an hour from the day's midnight."""
    for (start, low), (end, high) in zip(PRICES, PRICES[1:], strict=False):
        if start <= hours <= end:
            return low + (high - low) * (hours - start) / (end - start)
    raise ValueError(hours)


COMING = [[iso(MIDNIGHT + n * QUARTER), round((price(n / 4) + random.uniform(-0.6, 0.6)) / 100, 4)] for n in range(192)]


def runs(programs: dict[str, list[tuple[int, int]]], pattern: list[tuple[str | None, float, bool]]) -> list[dict]:
    """Return past runs, the latest first, from each one's program, hours ago and whether it is ignored."""
    result = []
    for program, ago, ignored in pattern:
        start = CLOCK - timedelta(hours=ago)
        used = curve(programs[program or next(iter(programs))], 0.1)
        if ignored:
            used = used[: len(used) // 3]
        energy = sum(used) / 1000
        result.append(
            {
                "id": iso(start),
                "start": iso(start),
                "end": iso(start + timedelta(minutes=len(used))),
                "energy": round(energy, 3),
                "cost": round(energy * random.uniform(0.06, 0.16), 4),
                "program": program,
                "ignored": ignored,
                "curve": used,
                "water": None,
            }
        )
    return result


def device(entry: str, name: str, icon: str, programs: dict[str, list[tuple[int, int]]], chosen: str) -> dict:
    """Return a device at rest."""
    return {
        "entry_id": entry,
        "name": name,
        "icon": icon,
        "entities": {},
        "currency": "EUR",
        "priced": True,
        "prices": COMING,
        "ranges": [],
        "programs": [{"id": program, "name": program, "curve": curve(phases)} for program, phases in programs.items()],
        "program": chosen,
        "reports_program": False,
        "runs": 41,
        "run": None,
        "shown": [],
        "warnings": [],
    }


def calendar(programs: dict[str, tuple[int, float, float | None]], weekday: float, weekend: float, most: int) -> dict:
    """Return a year's runs, from each program's minutes, energy and water, and how likely a day has runs and how many."""
    result = []
    for ago in range(430, 0, -1):
        day = MIDNIGHT - timedelta(days=ago)
        # Two weeks away in the summer.
        if day.month == 7 and 6 <= day.day < 20 or random.random() > (weekend if day.weekday() > 4 else weekday):
            continue
        start = day + timedelta(hours=random.uniform(8, 13))
        for _ in range(random.randint(1, most if day.weekday() > 4 else 1)):
            program = random.choice(list(programs))
            minutes, energy, water = programs[program]
            used = energy * random.uniform(0.9, 1.1)
            end = start + timedelta(minutes=round(minutes * random.uniform(0.95, 1.05)))
            result.append(
                {
                    "id": iso(start),
                    "start": iso(start),
                    "end": iso(end),
                    "energy": round(used, 3),
                    "cost": round(used * random.uniform(0.06, 0.16), 4),
                    "program": program,
                    "water": water and round(water * random.uniform(0.85, 1.15), 1),
                }
            )
            start = end + timedelta(minutes=random.uniform(5, 40))
    return {"currency": "EUR", "run_count": None, "runs": result}


def plan() -> dict:
    """Return the plan."""
    dishes = {"Eco 50": ECO, "Quick 45": QUICK}
    laundry = {"Cotton 40": COTTON, "Sport 30": SPORT}
    dishwasher = device("dishwasher", "Dishwasher", "mdi:dishwasher", dishes, "Eco 50")
    washer = device("washer", "Washing machine", "mdi:washing-machine", laundry, "Cotton 40")
    dryer = device("dryer", "Dryer", "mdi:tumble-dryer", {"Cupboard dry": DRY}, "Cupboard dry")
    # The same machine under another id, so that one plan has it both at rest and running.
    used = washer["programs"][0]["curve"][:47]
    washing = washer | {
        "entry_id": "washing",
        "run": {
            "start": iso(CLOCK - timedelta(minutes=47)),
            "program": "Cotton 40",
            "program_name": "Cotton 40",
            "cost": round(sum(used) / 1000 * 0.245, 4),
            "energy": round(sum(used) / 1000, 3),
            "curve": used,
            "end": None,
            "water": None,
        },
    }
    devices = [dishwasher, washer, dryer, washing]
    pattern = [("Eco 50", 22, False), (None, 46, False), ("Quick 45", 53, False), ("Eco 50", 75, True), ("Eco 50", 94, False)]
    pattern += [("Eco 50", 119, False), ("Quick 45", 143, False), ("Eco 50", 166, False), ("Eco 50", 191, False)]
    history = {
        "runs": runs(dishes, pattern),
        "programs": [
            {
                "id": name,
                "name": name,
                "runs": sum(program == name and not ignored for program, _, ignored in pattern),
                "ignored": sum(program == name and ignored for program, _, ignored in pattern),
            }
            for name in dishes
        ],
    }
    card = {"type": "custom:run-cycle-card"}
    planned = {**card, "devices": ["dishwasher", "washer", "dryer"]}
    running = {**card, "devices": ["washing", "dishwasher", "dryer"]}
    month = {"type": "custom:run-calendar-card", "devices": ["washer", "dishwasher", "dryer"]}
    washers = [{"selector": ".look-segment:nth-child(2)"}, {"selector": ".step button"}]
    calendars = {
        "dishwasher": calendar({"Eco 50": (150, 1.3, None), "Quick 45": (50, 1.0, None)}, 0.45, 0.6, 1),
        "washer": calendar({"Cotton 40": (115, 0.95, 48), "Sport 30": (45, 0.45, 38)}, 0.2, 0.65, 4),
        "dryer": calendar({"Cupboard dry": (100, 1.1, None)}, 0.12, 0.5, 3),
    }

    return {
        "resources": [f"custom_components/{DOMAIN}/www/run-cycle-card.js"],
        "clock": CLOCK.isoformat(),
        "states": {},
        "commands": {
            f"{DOMAIN}/devices": [
                {"result": [{key: each[key] for key in ("entry_id", "name", "icon")} for each in [washing, dishwasher, washer, dryer]]}
            ],
            f"{DOMAIN}/device": [{"with": {"entry_id": each["entry_id"]}, "result": each} for each in devices],
            f"{DOMAIN}/runs": [{"result": history}],
            f"{DOMAIN}/calendar": [{"with": {"entry_id": entry}, "result": runs} for entry, runs in calendars.items()],
        },
        "shots": [
            {
                "name": "dashboard",
                "width": 1000,
                "view": {
                    "type": "sections",
                    "max_columns": 2,
                    "sections": [{"type": "grid", "cards": [planned]}, {"type": "grid", "cards": [running]}],
                },
            },
            {"name": "run-cycle-planned", "width": 450, "card": planned},
            {"name": "run-cycle-running", "width": 450, "card": running},
            {
                "name": "run-cycle-line",
                "width": 450,
                "card": {"type": "custom:run-cycle-card", "layout": "line", "devices": ["dishwasher"]},
            },
            {
                "name": "run-cycle-runs",
                "width": 500,
                "view": {"type": "sections", "max_columns": 1, "sections": [{"type": "grid", "cards": [planned]}]},
                "clicks": [{"selector": ".look-header .icon-button"}],
            },
            # The washing machine's month and year before, which are whole, each with a popup.
            {
                "name": "run-calendar-month",
                "width": 450,
                "card": month,
                "clicks": [*washers, {"selector": f'.mark[data-mark^="{(datetime(2027, 2, 25) - datetime(1970, 1, 1)).days}"]'}],
            },
            {
                "name": "run-calendar-year",
                "width": 450,
                "card": {**month, "period": "year"},
                "clicks": [*washers, {"selector": f'.mark[data-mark="{(datetime(2026, 9, 20) - datetime(1970, 1, 1)).days}"]'}],
            },
        ],
    }


Path(__file__).with_name("screenshots.json").write_text(json.dumps(plan(), ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
