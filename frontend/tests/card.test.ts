import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HomeAssistant } from "../src/hass";
import "../src/run-cycle-card";
import type { DeviceData } from "../src/types";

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
    runs: 1,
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

it("shows each device's costs in its own currency", async () => {
    const { text } = await card([device("washer"), device("dryer", { currency: "CHF" })]);
    expect(text(".others .row-end small")).toEqual(["0.05 CHF, now 0.20"]);
});

it("adds the rest of the program to what a run has cost so far", async () => {
    const run = { start: iso(NOW - 30 * MINUTE), program: "normal", program_name: "Normal", cost: 0.08, energy: 0.5, curve: [] };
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

it("says in a line what it waits for", async () => {
    const said = async (changes: Partial<DeviceData>) => {
        const { element, text } = await card([device("washer", changes)], { layout: "line" });
        element.remove();
        return text(".look-rest-long")[0];
    };
    const run = { start: iso(NOW - 30 * MINUTE), program: "normal", program_name: "Normal", cost: 0.08, energy: 0.5, curve: [] };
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
