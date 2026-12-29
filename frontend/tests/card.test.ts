import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HomeAssistant } from "../src/hass";
import "../src/run-cycle-card";
import type { DeviceData, History } from "../src/types";

const MINUTE = 60_000;
const NOW = Date.parse("2026-03-10T10:00:00Z");
const iso = (at: number) => new Date(at).toISOString();

/** An hour's program at 1 kW, and eight hours of prices with a cheap one three hours from now. */
const device = (entry_id: string, changes: Partial<DeviceData> = {}): DeviceData => ({
    entry_id,
    name: entry_id,
    icon: null,
    entities: { running: `binary_sensor.${entry_id}`, program: `select.${entry_id}` },
    currency: "EUR",
    priced: true,
    prices: Array.from({ length: 32 }, (_, slot) => [iso(NOW + slot * 15 * MINUTE), slot >= 12 && slot < 16 ? 0.05 : 0.2]),
    ranges: [],
    programs: [{ id: "normal", name: "Normal", curve: Array<number>(60).fill(1000 / 60) }],
    program: "normal",
    reports_program: false,
    power: `sensor.${entry_id}_power`,
    shown: [],
    warnings: [],
    runs: 1,
    runs_ignored: false,
    run: null,
    ...changes,
});

async function card(devices: DeviceData[], config = {}) {
    const element = document.createElement("run-cycle-card");
    element.setConfig({ type: "custom:run-cycle-card", ...config });
    element.hass = {
        states: {},
        locale: { language: "en", time_format: "24" },
        config: { time_zone: "UTC" },
        callWS: (message: Record<string, unknown>) =>
            Promise.resolve(
                message.type === "run_cycle_planner/devices" ? devices : devices.find((each) => each.entry_id === message.entry_id),
            ),
    } as unknown as HomeAssistant;
    document.body.append(element);
    for (let round = 0; round < 10; round++) {
        await Promise.resolve();
        await element.updateComplete;
    }
    const text = (selector: string) =>
        [...element.shadowRoot!.querySelectorAll(selector)].map((each) => each.textContent!.replace(/\s+/g, " ").trim());
    return { element, text };
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
});

it("tells the cheapest start and what it saves", async () => {
    const { text } = await card([device("washer")]);
    expect(text(".banner b")).toEqual(["Start at 13:00"]);
    expect(text(".tile b")).toEqual(["5.0 c", "20 c", "15 c"]);
});

it("goes back to the cheapest start once a start picked by hand has passed", async () => {
    const { element, text } = await card([device("washer")]);
    const picking = element as unknown as { starts: Map<string, number> };
    picking.starts = new Map([["washer", NOW + 15 * MINUTE]]);
    await settle(element);
    expect(text(".banner b")).toEqual(["Start at 10:15"]);
    vi.advanceTimersByTime(31 * MINUTE);
    await settle(element);
    expect(text(".banner b")).toEqual(["Start at 13:00"]);
    expect(picking.starts.size).toBe(0);
});

it("redraws for a device's power only while its run is open", async () => {
    const run = {
        start: iso(NOW - 30 * MINUTE),
        program: "normal",
        program_name: "Normal",
        guessed: null,
        cost: 0.08,
        energy: 0.5,
        curve: [],
        end: null,
        water: null,
    };
    const shown = ["sensor.washer_door"];
    const { element } = await card([device("washer", { run, shown }), device("dryer", { run, shown: ["sensor.dryer_door"] })]);
    const drawn = vi.spyOn(element as unknown as { update: (changed: unknown) => void }, "update");
    const states = (changes: Record<string, string>) => {
        element.hass = {
            ...element.hass!,
            states: {
                ...element.hass!.states,
                ...Object.fromEntries(Object.entries(changes).map(([id, state]) => [id, { state, attributes: {} }])),
            },
        } as unknown as HomeAssistant;
    };
    states({ "sensor.dryer_power": "900", "sensor.dryer_door": "closed" });
    await settle(element);
    expect(drawn).not.toHaveBeenCalled();
    states({ "sensor.washer_power": "900" });
    await settle(element);
    expect(drawn).toHaveBeenCalledTimes(1);
    states({ "sensor.washer_door": "closed" });
    await settle(element);
    expect(drawn).toHaveBeenCalledTimes(2);
});

it("draws nothing new while a drag stays within the same step", async () => {
    const { element } = await card([device("washer")]);
    type Dragging = {
        setStart: (start: number) => void;
        move: (event: { clientX: number }) => void;
        drag?: Record<string, unknown>;
        update: (changed: unknown) => void;
    };
    const dragging = element as unknown as Dragging;
    const drawn = vi.spyOn(dragging, "update");
    dragging.setStart(NOW + 60 * MINUTE);
    await settle(element);
    dragging.setStart(NOW + 61 * MINUTE);
    await settle(element);
    expect(drawn).toHaveBeenCalledTimes(1);
    const range = [NOW, NOW + 8 * 60 * MINUTE];
    dragging.drag = {
        part: "to",
        x: 0,
        scale: MINUTE,
        range,
        start: NOW,
        known: NOW + 8 * 60 * MINUTE,
        length: 60 * MINUTE,
        dragged: range,
    };
    await settle(element);
    drawn.mockClear();
    dragging.move({ clientX: -1 });
    await settle(element);
    dragging.move({ clientX: -2 });
    await settle(element);
    expect(drawn).not.toHaveBeenCalled();
    dragging.move({ clientX: -30 });
    await settle(element);
    expect(drawn).toHaveBeenCalledTimes(1);
});

it("looks for the start in the range dragged to, which is never shorter than the program", async () => {
    const { element, text } = await card([device("washer")]);
    const slider = element.shadowRoot!.querySelector<HTMLElement>(".range")!;
    // A pixel is a minute.
    slider.getBoundingClientRect = () => ({ left: 0, width: 8 * 60 }) as DOMRect;
    slider.setPointerCapture = () => undefined;
    const pointer = async (type: string, clientX: number) => {
        slider.dispatchEvent(new PointerEvent(type, { clientX, button: 0, bubbles: true }));
        await settle(element);
    };
    await pointer("pointerdown", 8 * 60);
    await pointer("pointermove", 2 * 60);
    expect(text(".banner b")).toEqual(["Start at 13:00"]);
    await pointer("pointerup", 2 * 60);
    expect(text(".range > span")).toEqual(["now", "12:00"]);
    expect(text(".banner b")).toEqual(["Start now"]);
    await pointer("pointerdown", 2 * 60);
    await pointer("pointermove", 0);
    await pointer("pointerup", 0);
    expect(text(".range > span")).toEqual(["now–11:00"]);
});

it("asks no more for a device that is gone, though it was running", async () => {
    const run = {
        start: iso(NOW),
        end: null,
        program: null,
        program_name: null,
        guessed: null,
        cost: 0,
        energy: 0,
        curve: [],
        water: null,
    };
    const all = [device("washer"), device("dryer", { run })];
    const { element } = await card(all);
    const asked: unknown[] = [];
    element.hass = {
        ...element.hass!,
        callWS: ({ type, entry_id }: Record<string, unknown>) => {
            asked.push(entry_id);
            return String(type).endsWith("/devices")
                ? Promise.resolve([all[0]])
                : entry_id === "washer"
                  ? Promise.resolve(all[0])
                  : Promise.reject(new Error());
        },
    } as unknown as HomeAssistant;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    // Once a minute has passed since it was read, and then the list tells that it is gone.
    expect(asked.filter((id) => id === "dryer")).toHaveLength(1);
});

it("tries a failed read again at the next tick, not at every state change", async () => {
    const warned = device("washer", { warnings: ["binary_sensor.washer_warning"] });
    const { element } = await card([warned]);
    let asked = 0;
    const failing = (states: Record<string, unknown>) =>
        ({
            ...element.hass!,
            states,
            callWS: ({ type }: Record<string, unknown>) => {
                asked++;
                return String(type).endsWith("/devices") ? Promise.resolve([warned]) : Promise.reject(new Error());
            },
        }) as unknown as HomeAssistant;
    element.hass = failing({});
    (element as unknown as { read: (id: string) => Promise<void> }).read("washer");
    await settle(element);
    asked = 0;
    for (let change = 0; change < 5; change++) {
        element.hass = failing({ "binary_sensor.washer_warning": { state: change % 2 ? "on" : "off", attributes: {} } });
        await settle(element);
    }
    expect(asked).toBe(0);
    vi.advanceTimersByTime(20_000);
    await settle(element);
    expect(asked).toBe(2);
});

it("adds the rest of the program to what a run has cost so far", async () => {
    const run = {
        start: iso(NOW - 30 * MINUTE),
        program: "normal",
        program_name: "Normal",
        guessed: null,
        cost: 0.08,
        energy: 0.5,
        curve: [],
        end: null,
        water: null,
    };
    const { text } = await card([device("washer", { run })]);
    expect(text(".banner b")).toEqual(["Ready at about 10:30"]);
    expect(text(".tile b").slice(0, 2)).toEqual(["8.0 c", "18 c"]);
});

it("is one device in one row, which opens its whole card", async () => {
    const { element, text } = await card([device("washer"), device("dryer")], { layout: "line", devices: ["dryer"] });
    expect(text(".look-line-main")).toEqual(["dryer"]);
    expect(text(".look-rest-long")).toEqual(["at 13:00 · 5.0 c"]);
    expect(element.getGridOptions()).toMatchObject({ min_rows: 1, max_rows: 1 });
    const dialog = element.shadowRoot!.querySelector<HTMLDialogElement>(".look-dialog")!;
    dialog.showModal = () => dialog.setAttribute("open", "");
    element.shadowRoot!.querySelector<HTMLElement>(".look-line")!.click();
    const whole = dialog.querySelector("run-cycle-card")!;
    await whole.updateComplete;
    expect(whole.shadowRoot!.querySelector(".look-title")!.textContent).toBe("dryer");
    expect(whole.shadowRoot!.querySelector(".banner b")!.textContent).toBe("Start at 13:00");
    expect(whole.shadowRoot!.querySelector(".others")).toBeNull();
    // A state change that the line itself doesn't show still reaches the card in the dialog.
    const later = { ...element.hass!, states: { "sensor.other": { state: "1" } } } as unknown as HomeAssistant;
    element.hass = later;
    await element.updateComplete;
    expect(whole.hass).toBe(later);
});

it("keeps a start and a range set in the line's dialog", async () => {
    const { element, text } = await card([device("washer")], { layout: "line" });
    const dialog = element.shadowRoot!.querySelector<HTMLDialogElement>(".look-dialog")!;
    dialog.showModal = () => dialog.setAttribute("open", "");
    dialog.close = () => {
        dialog.removeAttribute("open");
        dialog.dispatchEvent(new Event("close"));
    };
    const open = async () => {
        element.shadowRoot!.querySelector<HTMLElement>(".look-line")!.click();
        const whole = dialog.querySelector("run-cycle-card")!;
        await whole.updateComplete;
        return whole;
    };
    const setting = (await open()) as unknown as { setRange: (range: number[]) => void; setStart: (start: number) => void };
    setting.setRange([NOW, NOW + 2 * 60 * MINUTE]);
    setting.setStart(NOW + 15 * MINUTE);
    dialog.close();
    await settle(element);
    expect(text(".look-rest-long")).toEqual(["at 10:15 · 20 c"]);
    const texts = (whole: HTMLElement, selector: string) =>
        [...whole.shadowRoot!.querySelectorAll(selector)].map((each) => each.textContent!.trim());
    const again = await open();
    expect(texts(again, ".banner b")).toEqual(["Start at 10:15"]);
    expect(texts(again, ".range > span")).toEqual(["now", "12:00"]);
});

/** The card's `hass` with an integration that answers with these devices, or fails, and with these runs, or fails. */
const answering = (element: { hass?: HomeAssistant }, devices?: DeviceData[], history?: History) =>
    ({
        ...element.hass!,
        callWS: ({ type, entry_id }: Record<string, unknown>) => {
            const answer = String(type).endsWith("/devices")
                ? devices
                : String(type).endsWith("/runs")
                  ? history
                  : devices?.find((each) => each.entry_id === entry_id);
            return answer ? Promise.resolve(answer) : Promise.reject(new Error());
        },
    }) as unknown as HomeAssistant;

const settle = async (element: { updateComplete: Promise<boolean> }) => {
    for (let round = 0; round < 10; round++) {
        await Promise.resolve();
        await element.updateComplete;
    }
};

it("closes the line's dialog from its button, also when the device is gone", async () => {
    const { element } = await card([device("washer")], { layout: "line", devices: ["washer"] });
    const root = element.shadowRoot!;
    const dialog = root.querySelector("dialog")!;
    root.querySelector<HTMLElement>(".look-line")!.click();
    const whole = dialog.querySelector("run-cycle-card")!;
    await whole.updateComplete;
    expect(whole.shadowRoot!.querySelectorAll(".look-header .icon-button")).toHaveLength(2);
    element.hass = answering(element, [device("dryer")]);
    await settle(element);
    vi.advanceTimersByTime(6 * MINUTE);
    await settle(element);
    await settle(whole);
    expect(root.querySelector(".look-line")).toBeNull();
    expect(root.querySelector("dialog")!.open).toBe(true);
    expect(whole.shadowRoot!.querySelector(".look-message-words")!.textContent).toBe("Device not found");
    whole.shadowRoot!.querySelector<HTMLElement>(".close")!.click();
    expect(root.querySelector("dialog")!.open).toBe(false);
});

it("tells why there is no device to show, under the title it was given", async () => {
    const said = async (devices: DeviceData[], config: Record<string, unknown>) => {
        const { element, text } = await card(devices, config);
        element.remove();
        return [text(".look-title")[0], text(".look-message-words")[0], text(".look-ids > div")];
    };
    expect(await said([], {})).toEqual([undefined, "Add a device in the integration's settings", []]);
    expect(await said([device("washer")], { devices: [] })).toEqual([undefined, "Select the devices in the card's settings", []]);
    expect(await said([device("washer")], { devices: ["gone"] })).toEqual([undefined, "Device not found", ["gone"]]);
    expect(await said([], { devices: ["a", "b"], title: "Laundry" })).toEqual(["Laundry", "2 devices not found", ["a", "b"]]);
});

it("looks again soon for a device that isn't there yet", async () => {
    const { element, text } = await card([], { devices: ["washer"] });
    element.hass = answering(element, [device("washer")]);
    vi.advanceTimersByTime(20_000);
    await settle(element);
    expect(text(".look-title")).toEqual(["washer"]);
});

it("has the device's name as its title, or one of its own, or none", async () => {
    const said = async (config: Record<string, unknown>) => {
        const { element, text } = await card([device("washer")], config);
        element.remove();
        return [...text(".look-title"), ...text(".look-sub")];
    };
    expect(await said({})).toEqual(["washer", "1 h, 1.0 kWh"]);
    expect(await said({ title: "Laundry" })).toEqual(["Laundry", "washer, 1 h, 1.0 kWh"]);
    expect(await said({ title: " " })).toEqual(["", "1 h, 1.0 kWh"]);
    const { text } = await card([device("washer")], { layout: "line", title: " " });
    expect(text(".look-line-main")).toEqual(["washer"]);
});

it("says that the runs can't be read, and shows them once they can", async () => {
    const { element, text } = await card([device("washer")]);
    const button = () => element.shadowRoot!.querySelector<HTMLElement>(".look-header .icon-button")!;
    element.hass = answering(element, [device("washer")]);
    button().click();
    await settle(element);
    expect(text(".look-message-words")).toEqual(["The runs and the programs are not available right now"]);
    element.shadowRoot!.querySelector<HTMLElement>(".close")!.click();
    element.hass = answering(element, [device("washer")], { runs: [], programs: [] });
    button().click();
    await settle(element);
    expect(text(".look-message-words")).toEqual(["No runs yet"]);
});

it.each([{}, { layout: "line", devices: ["washer"] }])("keeps a dialog open when a press in it ends beside it, with %o", async (config) => {
    const { element } = await card([device("washer")], config);
    const root = element.shadowRoot!;
    element.hass = answering(element, [device("washer")], { runs: [], programs: [{ id: "normal", name: "Normal", runs: 1, ignored: 0 }] });
    root.querySelector<HTMLElement>(".look-line, .look-header .icon-button")!.click();
    await settle(element);
    const dialog = root.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    const press = (target: Element, clientX: number) =>
        target.dispatchEvent(new PointerEvent("pointerdown", { clientX, bubbles: true, composed: true }));
    press(dialog.firstElementChild!, 0);
    dialog.dispatchEvent(new MouseEvent("click", { clientX: 50 }));
    expect(dialog.open).toBe(true);
    press(dialog, 50);
    dialog.dispatchEvent(new MouseEvent("click", { clientX: 50 }));
    expect(dialog.open).toBe(false);
});

it("makes no formatter anew on a redraw", async () => {
    const { element } = await card([device("washer"), device("dryer")]);
    const made = [vi.spyOn(Intl, "DateTimeFormat"), vi.spyOn(Intl, "NumberFormat")];
    element.requestUpdate();
    await element.updateComplete;
    expect(made.map((spy) => spy.mock.calls.length)).toEqual([0, 0]);
    made.forEach((spy) => spy.mockRestore());
});

it("says in a line what it waits for", async () => {
    const said = async (changes: Partial<DeviceData>) => {
        const { element, text } = await card([device("washer", changes)], { layout: "line" });
        element.remove();
        return text(".look-rest-long")[0];
    };
    const run = {
        start: iso(NOW - 30 * MINUTE),
        program: "normal",
        program_name: "Normal",
        guessed: null,
        cost: 0.08,
        energy: 0.5,
        curve: [],
        end: null,
        water: null,
    };
    expect(await said({ run })).toBe("ready at 10:30");
    expect(await said({ run: { ...run, program: null, program_name: null } })).toBe("running");
    expect(await said({ programs: [], program: null })).toBe("name the runs");
    expect(await said({ prices: [] })).toBe("no prices");
    expect(await said({ ranges: [[iso(NOW), iso(NOW + 30 * MINUTE)]] })).toBe("doesn't fit");
});

it("has room for one device in a line", () => {
    const element = document.createElement("run-cycle-card");
    expect(() => element.setConfig({ type: "custom:run-cycle-card", layout: "line", devices: ["a", "b"] })).toThrow(/devices/);
    expect(() => element.setConfig({ type: "custom:run-cycle-card", layout: "line", devices: ["a"] })).not.toThrow();
});

it("names the options it can't read", () => {
    const element = document.createElement("run-cycle-card");
    expect(() => element.setConfig({ type: "custom:run-cycle-card", chart_rows: 9, price_low: "5" } as never)).toThrow(
        /chart_rows, price_low/,
    );
});

it("believes the device about the end of a program's first run, and tells what it is doing", async () => {
    const run = {
        start: iso(NOW - 30 * MINUTE),
        program: "eco",
        program_name: "Eco",
        guessed: null,
        cost: 0.08,
        energy: 0.5,
        curve: [],
        water: 19.8,
    };
    const washer = device("washer", { shown: ["sensor.phase", "sensor.gone"], run: { ...run, end: iso(NOW + 45 * MINUTE) } });
    const { element, text } = await card([washer]);
    const phase = (state: string) =>
        ({
            ...element.hass!,
            states: { "sensor.phase": { entity_id: "sensor.phase", state, attributes: {} } },
        }) as unknown as HomeAssistant;
    element.hass = phase("wash");
    await element.updateComplete;
    expect(text(".banner b")).toEqual(["Ready at about 10:45"]);
    expect(text(".banner small > span")).toEqual(["Running for 30 min, 45 min left", "wash, 20 L"]);
    element.hass = phase("rinse");
    await element.updateComplete;
    expect(text(".banner small > span")[1]).toBe("rinse, 20 L");
});

it("doesn't deny a program whose runs are all ignored", async () => {
    const dryer = device("dryer", { programs: [], program: null, runs_ignored: true });
    const { text } = await card([dryer, { ...dryer, entry_id: "other" }]);
    expect(text(".banner b")).toEqual(["Runs are ignored"]);
    expect(text(".tile b")).toEqual(["Take a run back"]);
    expect(text(".row small")[0]).toBe("runs ignored");
});

it("shows the power only during a run, as it changes", async () => {
    const run = {
        start: iso(NOW - MINUTE),
        end: null,
        program: null,
        program_name: null,
        guessed: null,
        cost: 0,
        energy: 0,
        curve: [],
        water: null,
    };
    for (const [under, shown] of [
        [run, ["1,920 W", "80 W", ""]],
        [null, ["", "", ""]],
    ] as const) {
        const { element, text } = await card([device("washer", { run: under })]);
        for (const [index, state] of ["1920.4", "80.0", "unavailable"].entries()) {
            const reading = { entity_id: "sensor.washer_power", state, attributes: { unit_of_measurement: "W" } };
            element.hass = { ...element.hass!, states: { "sensor.washer_power": reading } };
            await element.updateComplete;
            expect(text(".banner .power").join()).toBe(shown[index]);
        }
    }
});

it("fits the rest of the program to the time the device says is left", async () => {
    const run = {
        start: iso(NOW - 30 * MINUTE),
        program: "normal",
        program_name: "Normal",
        guessed: null,
        cost: 0.08,
        energy: 0.5,
        curve: [8],
        water: null,
    };
    const { text } = await card([device("washer", { run: { ...run, end: iso(NOW + 15 * MINUTE) } })]);
    // A quarter of an hour at 1 kW and 20 c.
    expect(text(".tile b").slice(0, 2)).toEqual(["8.0 c", "13 c"]);
    expect(text(".times")).toEqual(["09:30–10:15"]);
});

it("warns only of what is on", async () => {
    const { element } = await card([device("washer", { warnings: ["binary_sensor.detergent", "binary_sensor.softener"] })]);
    const states = {
        "binary_sensor.detergent": { entity_id: "binary_sensor.detergent", state: "on", attributes: { friendly_name: "Detergent low" } },
        "binary_sensor.softener": { entity_id: "binary_sensor.softener", state: "off", attributes: {} },
    };
    element.hass = { ...element.hass!, states } as unknown as HomeAssistant;
    await element.updateComplete;
    const warnings = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".warning")];
    expect(warnings.map((each) => each.title)).toEqual(["Detergent low"]);
    const opened = vi.fn();
    element.addEventListener("hass-more-info", (event) => opened((event as CustomEvent).detail));
    warnings[0]!.click();
    expect(opened).toHaveBeenCalledWith({ entityId: "binary_sensor.detergent" });
});

it("leaves the program of a run under way to the device", async () => {
    const run = {
        start: iso(NOW - MINUTE),
        end: null,
        program: null,
        program_name: null,
        guessed: null,
        cost: 0,
        energy: 0,
        curve: [],
        water: null,
    };
    const { text } = await card([device("dryer", { run })]);
    expect(text(".look-pill")).toEqual([]);
    expect(text(".advice.tall")).toHaveLength(1);
    expect(text(".banner small")).toEqual(["Running for 1 min"]);
    const told = await card([device("washer", { reports_program: true, run: { ...run, program: "eco", program_name: "Eco" } })]);
    expect(told.text("span.look-pill")).toEqual(["Eco"]);
    expect(told.text(".advice.tall")).toEqual([]);
});

it("has the power under the title on a narrow card, where it would cut the time off", async () => {
    const run = {
        start: iso(NOW - MINUTE),
        end: null,
        program: null,
        program_name: null,
        guessed: null,
        cost: 0,
        energy: 0,
        curve: [],
        water: null,
    };
    const { element, text } = await card([device("washer", { run })]);
    const reading = { entity_id: "sensor.washer_power", state: "80", attributes: { unit_of_measurement: "W" } };
    element.hass = { ...element.hass!, states: { "sensor.washer_power": reading } };
    (element as unknown as { narrow: boolean }).narrow = true;
    await element.updateComplete;
    expect(text(".banner .power")).toEqual([]);
    expect(text(".banner small > span")).toEqual(["Running for 1 min", "80 W"]);
});

it("marks a guessed program, and tells by it when the run is ready", async () => {
    const run = {
        start: iso(NOW - 30 * MINUTE),
        end: null,
        program: null,
        program_name: null,
        cost: 0.08,
        energy: 0.5,
        curve: [],
        water: null,
    };
    const { text } = await card([device("dryer", { run: { ...run, guessed: "normal" } })]);
    expect(text("span.look-pill")).toEqual(["Normal?"]);
    expect(text(".banner b")).toEqual(["Ready at about 10:30"]);
    expect(text(".tile b").slice(0, 2)).toEqual(["8.0 c", "18 c"]);
});

it("offers the changes of the runs and the programs only to an administrator", async () => {
    const past = { id: "1", start: iso(NOW - 120 * MINUTE), end: iso(NOW - 60 * MINUTE), energy: 1, cost: 0.1, water: null, curve: [] };
    const history = { runs: [{ ...past, program: null, ignored: false }], programs: [] } as unknown as History;
    const washer = device("washer", { programs: [], program: null });
    const shown = async (is_admin: boolean) => {
        const { element, text } = await card([washer]);
        // A new locale draws the card again, as its user never changes.
        element.hass = { ...answering(element, [washer], history), locale: { language: "en" }, user: { is_admin } } as HomeAssistant;
        await settle(element);
        const buttons = text("button.tile");
        const opening = element as unknown as { openDialog: (which: string) => Promise<void>; openHistory: () => void };
        opening.openDialog = async (which) => void Object.assign(element, { dialog: which });
        opening.openHistory();
        await settle(element);
        return { buttons, rows: text("button.row"), names: text(".row-text b") };
    };
    const admin = await shown(true);
    expect(admin.buttons).toHaveLength(1);
    expect(admin.rows).toHaveLength(1);
    expect(admin.names).toEqual(["Name the program"]);
    expect(await shown(false)).toEqual({ buttons: [], rows: [], names: ["–"] });
});

it("tells only an administrator to name the runs", async () => {
    const shown = async (config: object, is_admin: boolean, changes: Partial<DeviceData>) => {
        const { element, text } = await card([device("washer", { programs: [], program: null, ...changes })], config);
        // A new locale draws the card again, as its user never changes.
        element.hass = { ...element.hass!, locale: { language: "en" }, user: { is_admin } } as HomeAssistant;
        await settle(element);
        return text;
    };
    const said = async (is_admin: boolean, changes: Partial<DeviceData> = {}) => {
        const whole = await shown({}, is_admin, changes);
        const line = await shown({ layout: "line" }, is_admin, changes);
        return [...whole(".banner b, .banner small"), ...line(".look-rest-long"), line(".look-line.issue").length];
    };
    expect(await said(true)).toEqual(["No programs yet", "Name a run to make its program", "name the runs", 1]);
    expect(await said(false)).toEqual(["No programs yet", "", "no programs", 0]);
    expect(await said(false, { runs_ignored: true })).toEqual(["Runs are ignored", "", "runs ignored", 0]);
    expect(await said(false, { runs: 0 })).toEqual(["No programs yet", "The first run appears here once it is over", "no programs", 0]);
});

it("shows costs whole in a currency whose hundredths have no name here", async () => {
    const { text } = await card([device("washer", { currency: "CHF" })]);
    expect(text(".tile b")).toEqual(["0.05 CHF", "0.20 CHF", "0.15 CHF"]);
});
