# Run cycle planner

Home Assistant integration that learns how a dishwasher, a washing machine or anything else that runs in cycles uses
electricity, and tells when starting it is cheapest.

[![GitHub Release][releases-shield]][releases] [![GitHub Release Date][release-date-shield]][releases] [![Downloads][downloads-shield]][releases] [![Marketplace][marketplace-shield]][marketplace] [![License][license-shield]](LICENSE)

<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/dashboard-light.png#gh-light-mode-only" width="1000" alt="A dashboard with two cards. On the first the dishwasher is cheapest to start in the night, with the cost, the cost if started now and the saving, its load curve over the coming prices, and the washing machine and the dryer listed below. On the second the dishwasher is running, with the time it is ready, the cost so far and of the whole run">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/dashboard-dark.png#gh-dark-mode-only" width="1000" alt="A dashboard with two cards. On the first the dishwasher is cheapest to start in the night, with the cost, the cost if started now and the saving, its load curve over the coming prices, and the washing machine and the dryer listed below. On the second the dishwasher is running, with the time it is ready, the cost so far and of the whole run">

The data in the pictures is made up.

## What is it?

Run cycle planner follows the power of a device and records each of its runs, from start to end, with the energy, the cost
and the load curve. You name a run once, such as Eco 50, and it becomes a program. A program's curve is the average of its
latest five runs.

With a price sensor that knows the coming prices, the planner lays the program's curve over them and finds the cheapest
time to start. The curve matters, as a dishwasher uses most of its energy in two short heatings and next to none in
between.

It starts nothing by itself. It tells the time on its card, in sensors and as an action's answer, and you start the device
or have an automation do it.

A device needs only a power sensor, such as a smart plug's. One that tells Home Assistant by itself whether it is running,
or which program it has, can be followed by that instead. The price is optional too, and without it the runs are still
recorded.

Two dashboard cards come with the integration. The [Run cycle card](#run-cycle-card) tells when to start a device, and the
[Run calendar card](#run-calendar-card) shows the runs that have been.

## Installation

### With the Marketplace

1. Open Settings › Marketplace, choose Add from link and paste `https://github.com/jesmak/run_cycle_planner`
2. Open Run cycle planner in the Marketplace and choose Install
3. Restart Home Assistant
4. In Settings, open Devices & services, add an integration and choose Run cycle planner
5. Refresh your browser to make the cards usable and visible in the card picker

### Manual

1. Copy `custom_components/run_cycle_planner` from the source code of the [latest release][releases] to the
   `config/custom_components` folder of your Home Assistant installation
2. Restart Home Assistant
3. In Settings, open Devices & services, add an integration and choose Run cycle planner
4. Refresh your browser to make the cards usable and visible in the card picker

## Settings

Each device is an entry of its own. Every setting besides the name can be changed later from the entry's options.

When a device is added, its old runs are read from Home Assistant's history, as far back as it goes but at most 30 days, so
there are usually runs to name right away.

### Device

| Name                    | Type    | Description                                                                                                                                               | Default  |
| ----------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Name                    | text    | Such as the name of the appliance                                                                                                                         | required |
| Icon                    | icon    | Shown on the card                                                                                                                                         |          |
| Power sensor            | entity  | The power the device draws right now                                                                                                                      | required |
| Minimum power of a run  | watts   | The device is running when it draws at least this much                                                                                                    | 10       |
| Pause that ends a run   | minutes | A run is over when the power has stayed below the minimum for this long. The run ends where the pause began                                               | 5        |
| Shortest run            | minutes | Anything shorter is not counted as a run                                                                                                                  | 2        |
| Find the cheapest start | boolean | Off for a device that you only want to follow. It then has no programs, is only on the calendar card and keeps its runs without their curves              | on       |
| Whether it is running   | entity  | Used instead of the minimum power, for a device that has such an entity                                                                                   |          |
| States when it runs     | list    | The entity's states that mean running. Empty for a binary sensor whose on means running                                                                   |          |
| The device's program    | entity  | One or more entities whose states together tell the program, such as the program and the temperature. Without them you name the runs yourself on the card |          |
| When the run ends       | entity  | The time the device itself expects to be ready. Used instead of the program's usual length, and works from a program's first run                          |          |
| Water meter             | entity  | The device's total water consumption, for the water of each run in litres                                                                                 |          |
| Shown while running     | entity  | One or more entities whose states the card shows during a run, such as the phase and the spin speed                                                       |          |
| Warnings                | entity  | Binary sensors that have an icon on the card while they are on, such as one for running out of detergent                                                  |          |

The minimum power and the pause decide what is a run. Choose a minimum above what the device draws when it is idle, and a
pause longer than the ones within a run. A dryer that turns its drum now and then after it has finished needs a minimum
above what the turning takes.

A device that tells by itself whether it is running needs neither. Its run is over when it says so, and a new start always
begins a new run, however soon it comes. If the device also tells when it is paused, choose an entity with that state and
add it to the states when it runs, such as `active` and `pause`. Otherwise a pause ends the run. The pause that ends a run is
then only for times when the entity is unavailable.

### Price of electricity

| Name              | Type   | Description                                                                                                                                                           | Default              |
| ----------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Price sensor      | entity | A sensor with the price of the moment as its state and the coming prices in its [attributes](#price-sensors). Without it the runs have no costs and no cheapest start |                      |
| Unit of the price | choice | Whole currency units, such as euros, or hundredths, such as cents                                                                                                     | whole currency units |
| Usual time        | time   | The time of day when you usually run the device, such as from 18:00 to 7:00. The cheapest start is looked for within it. Empty to use all known prices                |                      |

A new device gets the price sensor of the one added before it.

### Price sensors

The coming prices are read from a sensor's attributes in either of two forms, by the quarter hour or by the hour.

| Today's list   | Tomorrow's list   | Each price's start and price |
| -------------- | ----------------- | ---------------------------- |
| `prices_today` | `prices_tomorrow` | `time`, `price`              |
| `raw_today`    | `raw_tomorrow`    | `start`, `value`             |

## Programs

A run of a device that doesn't tell its program is unnamed until you name it on the card, under Runs and programs.
Naming it gives it a program you have, or makes a new one. A run can be named once it is over.

From then on, a finished run that is like one of your programs gets its name by itself. The length may differ from the
program's average by 10 %, the energy by 15 %, and the load curves have to be alike too. A run that is like none of your
programs, or like several, is left for you to name.

While a run is under way, its program is guessed from how it has begun. The guess is shown with a question mark, and the
end time and the cost of the whole run come from it. It is made as soon as the run is like one of your programs and
clearly less like the others and your earlier unnamed runs, so programs that begin alike are told apart only once they
differ. It is dropped when the energy used so far is over 15 % off the program's. The guess isn't saved. The run gets its
program when it is over, as above.

A run that isn't like the others, such as one that was interrupted, can be ignored. It stays in the list, greyed, but is
left out of its program's average. A run cut by a break in the power readings, or by Home Assistant being off for long, is ignored by
itself, and can be taken back.

A program the device tells is named the way Home Assistant shows the entity's state, so a code with a translation gets its
translated name. When two codes are translated the same, the code is shown too. You can rename such a program like any other.

Removing a program leaves its runs in the list without a name. A program the device tells comes back with its next run.

A run can also be removed for good, such as a short test. A program whose only run is removed goes with it.

The totals count every run, ignored and removed ones included, as the energy was used all the same. All other runs are
kept, but only the latest 200 are listed and have their curves.

## Entities

| Entity              | What it is                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| Running             | On from a run's start to its end                                                                        |
| Run                 | An event entity for a run's start and end, [below](#events)                                             |
| Runs                | How many runs there have been                                                                           |
| Total energy        | The energy of all runs                                                                                  |
| Total cost          | The cost of all runs                                                                                    |
| Program             | The program that is planned. An automation can change it by its name                                    |
| Cheapest start      | When to start the program within the usual time. Without one, the `problem` attribute says why          |
| Cheapest cost       | What the program costs when started then                                                                |
| Cost if started now | What it costs when started at once                                                                      |
| Run ends            | While the device runs, when it says it is ready, or when its program, known or guessed, is usually over |

The costs need a price sensor. The entities from Program on are only for a device with Find the cheapest start on.

While the device runs, Running has the attributes `program`, `start` and `end`, for cards and templates. The program and
the end are empty when they aren't known. A guessed program isn't in `program`, but the end comes from it.

The cheapest start's `problem` is `no_program`, `no_prices` when the prices of the usual time aren't known yet, or
`too_short` when the program doesn't fit in it.

## Events

The Run event entity has two events. `started` comes when a run starts, with its `start` and `program`. `finished` comes
when it is over, with its `start`, `end`, `minutes`, `energy` in kilowatt-hours, `cost`, `water` in litres and `program`.
The program is empty when it isn't known, and so is the water without a meter or when the meter couldn't be read at the
start.

With the minimum power, the end is known only after the pause that ends a run, so `finished` comes that much later. When
the device tells by itself that it is done, `finished` comes a minute later, as its water meter can be behind.

## Actions

`run_cycle_planner.find_cheapest_start` answers when to start a program, for an automation or a script of your own.

| Name              | Type   | Description                                                                | Default            |
| ----------------- | ------ | -------------------------------------------------------------------------- | ------------------ |
| `config_entry_id` | string | The device. The action's editor lists them by name                         | required           |
| `program`         | string | The program's name                                                         | the chosen program |
| `earliest`        | time   | The earliest time to start, the next time the clock shows it               | now                |
| `ready_by`        | time   | When the program must be over, the next time the clock shows it after that | last known price   |

When neither time is given, the start is looked for within the device's usual time, if it has one.

The answer has the `program`, its `start` and `end`, the `cost`, the `cost_now` if started at once, and the `currency`. The
action fails with an explanation when there is no answer, such as when the program doesn't fit in the time.

## Run cycle card

<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-planned-light.png#gh-light-mode-only" width="400" alt="The card advising when to start the dishwasher, with the cost, the cost now and the saving, the load curve over the coming prices, a slider for the time, and the washing machine and the dryer below">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-planned-dark.png#gh-dark-mode-only" width="400" alt="The card advising when to start the dishwasher, with the cost, the cost now and the saving, the load curve over the coming prices, a slider for the time, and the washing machine and the dryer below">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-running-light.png#gh-light-mode-only" width="400" alt="The card while the washing machine runs, with the time it is ready, the cost so far and of the whole run, the energy, the load curve with the present moment on it, and a progress bar">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-running-dark.png#gh-dark-mode-only" width="400" alt="The card while the washing machine runs, with the time it is ready, the cost so far and of the whole run, the energy, the load curve with the present moment on it, and a progress bar">

The card shows one device at a time, with the rest in a list below it, as icons at the top or in a menu in the title. The
list tells each one's cheapest start, or that it is running.

The program is chosen from the pills. The chart has the program's curve at its cheapest start over the coming prices, and
dragging the curve, or pressing the chart, shows what another start costs. The arrow in the banner goes back to the
cheapest.

The slider under the chart is the time the cheapest start is looked for in. It starts as the device's usual time. Both
ends can be dragged, and so can the part between them. When the program doesn't fit in the time, or its prices aren't known
yet, the card says so and offers times that work. A time or a start set by hand stays on that screen, and doesn't change the
sensors.

While the device runs, the card shows when it is ready, the power it is using, what the run has cost so far and what all
of it will cost. With the entities set in the device's settings it also shows what the device is doing and the water
used so far. The icon of a warning that is on is in the title, and pressing it opens the entity.

The clock button opens the runs and the programs, where runs are named, ignored and removed, and programs renamed and removed.

<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-runs-light.png#gh-light-mode-only" width="500" alt="The dishwasher's runs, each with its program, time, length, small load curve, cost and energy. One has no name yet, and an ignored one is greyed">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-runs-dark.png#gh-dark-mode-only" width="500" alt="The dishwasher's runs, each with its program, time, length, small load curve, cost and energy. One has no name yet, and an ignored one is greyed">

`layout: line` is one device in one row, with its cheapest start and cost, or when its run is ready. Pressing it opens the
whole card in a dialog.

<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-line-light.png#gh-light-mode-only" width="450" alt="The card as one row, with the dishwasher's cheapest start and what it costs">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-cycle-line-dark.png#gh-dark-mode-only" width="450" alt="The card as one row, with the dishwasher's cheapest start and what it costs">

### Card options

The card has a visual editor. Add **Run cycle card** from the card picker. Every option can also be written by hand. The
card's height comes from its options and the number of devices, and the layout tab doesn't change it. It stays the same
whatever the devices are doing.

| Name         | Type   | Description                                                                                                                                                                                 | Default                         |
| ------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `type`       | string | `custom:run-cycle-card`                                                                                                                                                                     | required                        |
| `layout`     | string | `full`, or `line` for one device in one row                                                                                                                                                 | `full`                          |
| `title`      | string | The title. The device's name is then under it, and a line has only the title. A space hides the title, but a line always has the device's name                                              | the device's name               |
| `devices`    | list   | The devices to show, as the ids of their entries. The editor lists them by name. A line takes one                                                                                           | all, or the first one on a line |
| `selector`   | string | How the device is chosen. `list` is a list below the chart, `segments` icons at the top and `menu` a menu in the title. More than eight devices don't fit as icons, and are shown as a list | `list`                          |
| `list_rows`  | number | The greatest height of the list, in rows of a sections view. A longer list scrolls                                                                                                          | every device                    |
| `chart_rows` | number | The height of the chart, in rows                                                                                                                                                            | `2`                             |
| `price_low`  | number | A price below this is cheap, and drawn in green                                                                                                                                             |                                 |
| `price_high` | number | A price from this up is expensive, and drawn in red                                                                                                                                         |                                 |

The limits are per kilowatt-hour in the unit the card shows, such as cents. They are drawn on the chart as dashed lines.
Without them the colors go from green to red between the cheapest and the most expensive known price.

## Run calendar card

<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-calendar-month-light.png#gh-light-mode-only" width="400" alt="The washing machine's February as a calendar with a dot for each run, a popup with one run's program, duration, energy, cost and water, and the month's totals below">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-calendar-month-dark.png#gh-dark-mode-only" width="400" alt="The washing machine's February as a calendar with a dot for each run, a popup with one run's program, duration, energy, cost and water, and the month's totals below">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-calendar-year-light.png#gh-light-mode-only" width="400" alt="The washing machine's year with a square for each day, stronger in color the more runs it had, a popup listing one day's four runs, and the year's totals below">
<img src="https://raw.githubusercontent.com/jesmak/run_cycle_planner/main/docs/images/run-calendar-year-dark.png#gh-dark-mode-only" width="400" alt="The washing machine's year with a square for each day, stronger in color the more runs it had, a popup listing one day's four runs, and the year's totals below">

The card shows every recorded run of one device at a time, for a week, a month or a year. It has all of the integration's
devices, those that are only followed too.

- In a week, each run is at its time of day and as long as it lasted. One that went past midnight continues on the next day
- In a month, each run is a dot on the day it started. A day with more than ten runs has their number instead
- In a year, each day is a square, stronger in color the more runs it had

Pointing at a run tells its times, program, duration, energy, cost and water, as far as they are known. In a year it tells
the day's runs. A press keeps the popup open until you press elsewhere, and the arrow keys go from one to the next. The
arrows in the title go to the periods before, as far back as there are runs.

The tiles count the runs that started in the period, with their duration, energy, cost and water, and the average of each.
Ignored runs are included, and removed ones aren't. The cost is there for a device with a price, and the water for one
with a water meter.

### Calendar card options

The card has a visual editor. Add **Run calendar card** from the card picker. The card's height comes from `calendar_rows`
alone, and the layout tab doesn't change it.

| Name            | Type   | Description                                                                     | Default  |
| --------------- | ------ | ------------------------------------------------------------------------------- | -------- |
| `type`          | string | `custom:run-calendar-card`                                                      | required |
| `devices`       | list   | The devices to show, as the ids of their entries. The editor lists them by name | all      |
| `period`        | string | The period the card opens with, `week`, `month` or `year`                       | `month`  |
| `calendar_rows` | number | The height of the calendar, in rows of a sections view, from 4 to 6             | `4`      |

## Examples

A notice when a run is over:

```yaml
triggers:
  - trigger: state
    entity_id: event.dishwasher_run
    not_from: unavailable
conditions:
  - condition: state
    entity_id: event.dishwasher_run
    attribute: event_type
    state: finished
actions:
  - action: notify.notify
    data:
      message: >-
        The dishwasher is ready.
        It used {{ state_attr("event.dishwasher_run", "energy") | round(1) }} kWh.
```

A dishwasher that is filled in the evening and started at the cheapest time before the morning, by a button of its own:

```yaml
triggers:
  - trigger: state
    entity_id: input_button.dishwasher_is_full
actions:
  - action: run_cycle_planner.find_cheapest_start
    data:
      config_entry_id: 01JEXAMPLEDISHWASHER00000
      ready_by: "07:00:00"
    response_variable: best
  - delay: "{{ [(as_datetime(best.start) - now()).total_seconds(), 0] | max }}"
  - action: button.press
    target:
      entity_id: button.dishwasher_start
```

The card with a menu of two devices and price limits:

```yaml
type: custom:run-cycle-card
selector: menu
devices:
  - 01JEXAMPLEDISHWASHER00000
  - 01JEXAMPLEWASHER000000000
price_low: 8
price_high: 20
```

## Data

Everything is calculated in Home Assistant from your own entities. Nothing is sent anywhere. The runs are kept in Home
Assistant's storage.

## Translating

The integration's texts are in `custom_components/run_cycle_planner/translations/`, one JSON file per language, named by
its language code, such as `en.json` and `fi.json`. To add a language, copy `en.json` to the new language's code and
translate the values.

The cards' texts are in `frontend/src/localize/languages/`, in the same way. The cards find a new file by themselves and use
it when Home Assistant is set to that language. A text left out falls back to English. A file may name a region, such as
`pt-br.json`. It is used for `pt-BR`, falling back to a file for the language alone (`pt.json`), and then to English.

| Language | State      |
| -------- | ---------- |
| English  | Up to date |
| Finnish  | Up to date |

## Development

Requires Python 3.14, the version the current Home Assistant needs.

```
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest
```

| Path                                                 | What it contains                                           |
| ---------------------------------------------------- | ---------------------------------------------------------- |
| `custom_components/run_cycle_planner/runs.py`        | Telling runs from the power, free of Home Assistant        |
| `custom_components/run_cycle_planner/planner.py`     | A program's curve and its cheapest start, free of it too   |
| `custom_components/run_cycle_planner/controller.py`  | A device's runs, programs, plan and storage                |
| `custom_components/run_cycle_planner/history.py`     | Reading a new device's old runs from the recorder          |
| `custom_components/run_cycle_planner/readings.py`    | What the states of a device's entities mean                |
| `custom_components/run_cycle_planner/prices.py`      | Reading a price sensor's coming prices                     |
| `custom_components/run_cycle_planner/websocket.py`   | A device as the card reads it, and the changes to its runs |
| `custom_components/run_cycle_planner/config_flow.py` | The settings                                               |
| `custom_components/run_cycle_planner/card.py`        | Serving the card and its dashboard resource                |
| `custom_components/run_cycle_planner/www/`           | The built card, committed                                  |
| `frontend/`                                          | The card's source, TypeScript and lit                      |
| `tests/`                                             | Tests, run with pytest and made-up devices and prices      |

The card is a project of its own in `frontend/`, and takes its version from the integration's `manifest.json`. Its checks
need Node 22.13 or newer.

```
cd frontend
npm install
npm run check
```

`npm run check` type-checks, lints, checks the formatting, runs the tests and builds the card into
`custom_components/run_cycle_planner/www/`. A pre-commit hook refuses a built card that the staged sources don't build to.
Switch it on once per clone with `git config core.hooksPath .githooks`.

## Contributing

Pull requests are welcome. Open them against the `dev` branch, where the work for the next release is collected.
`main` holds the latest release and moves only when a new one is made, so this README always describes the released
version.

## Support

Hey dude! Help me out for a couple of :beers: or a :coffee:!

<a href="https://www.buymeacoffee.com/jesmak"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-black.png" height="40" alt="Buy me a coffee"></a>

## License

MIT, see [LICENSE](LICENSE).

[releases-shield]: https://img.shields.io/github/release/jesmak/run_cycle_planner.svg?style=for-the-badge
[release-date-shield]: https://img.shields.io/github/release-date/jesmak/run_cycle_planner?style=for-the-badge
[releases]: https://github.com/jesmak/run_cycle_planner/releases
[downloads-shield]: https://img.shields.io/github/downloads/jesmak/run_cycle_planner/total.svg?style=for-the-badge
[marketplace-shield]: https://img.shields.io/badge/Marketplace-Custom-orange.svg?style=for-the-badge
[marketplace]: https://my.home-assistant.io/redirect/marketplace_repository/?owner=jesmak&repository=run_cycle_planner&category=integration
[license-shield]: https://img.shields.io/github/license/jesmak/run_cycle_planner.svg?style=for-the-badge
