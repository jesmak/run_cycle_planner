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

it("names the options it can't read", () => {
    const element = document.createElement("run-cycle-card");
    expect(() => element.setConfig({ type: "custom:run-cycle-card", chart_rows: 9, price_low: "5" } as never)).toThrow(
        /chart_rows, price_low/,
    );
});
