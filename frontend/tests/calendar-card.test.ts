import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { HomeAssistant } from "../src/hass";
import "../src/run-calendar-card";
import type { CalendarData, CalendarRun, RunCalendarCardConfig } from "../src/types";

const NOW = Date.parse("2026-03-18T10:00:00Z");

const run = (start: string, minutes: number, changes: Partial<CalendarRun> = {}): CalendarRun => ({
    id: start,
    start: `${start}:00+00:00`,
    end: new Date(Date.parse(`${start}:00Z`) + minutes * 60_000).toISOString(),
    energy: 1.5,
    cost: 0.2,
    program: "Eco 50",
    water: null,
    ...changes,
});

async function card(devices: Record<string, CalendarRun[]>, config: Partial<RunCalendarCardConfig> = {}) {
    const element = document.createElement("run-calendar-card");
    element.setConfig({ type: "custom:run-calendar-card", ...config });
    const calls: Record<string, unknown>[] = [];
    const answer = (message: Record<string, unknown>): unknown =>
        message.type === "run_cycle_planner/devices"
            ? Object.keys(devices).map((entry_id) => ({ entry_id, name: entry_id, icon: null }))
            : ({ currency: "EUR", run_count: "sensor.count", runs: devices[message.entry_id as string]! } satisfies CalendarData);
    element.hass = {
        states: {},
        locale: { language: "en", time_format: "24", first_weekday: "monday" },
        config: { time_zone: "Europe/Helsinki" },
        callWS: (message: Record<string, unknown>) => (calls.push(message), Promise.resolve(answer(message))),
    } as unknown as HomeAssistant;
    document.body.append(element);
    const settle = async () => {
        for (let round = 0; round < 10; round++) {
            await Promise.resolve();
            await element.updateComplete;
        }
    };
    await settle();
    const all = (selector: string) => [...element.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
    const text = (selector: string) => all(selector).map((each) => each.textContent!.replace(/\s+/g, " ").trim());
    const click = async (selector: string, index = 0) => {
        all(selector)[index]!.click();
        await settle();
    };
    return { element, calls, all, text, click, settle };
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
});

it("puts a run on its day in Home Assistant's time zone and sums the month", async () => {
    const { all, text } = await card({ washer: [run("2026-02-10T10:00", 60), run("2026-03-01T22:30", 90), run("2026-03-17T08:00", 30)] });
    expect(all(".mark").map((mark) => mark.getAttribute("aria-label"))).toEqual(["Mon, 3/2 at 00:30–02:00", "Tue, 3/17 at 10:00–10:30"]);
    expect(text(".tile b")).toEqual(["2", "2.0 h", "3.0 kWh", "40 c"]);
    // 1 March 2026 is a Sunday, the last of the week's days.
    expect(all(".day")[0]!.getAttribute("style")).toContain("grid-column-start: 7");
});

it("tells a run's details without those it doesn't have, and closes on a press elsewhere", async () => {
    const { click, text } = await card({ pump: [run("2026-03-17T08:00", 30, { cost: null, program: null })] });
    await click(".mark");
    expect(text(".look-tip td")).toEqual(["Duration", "30 min", "Energy", "1.50 kWh"]);
    await click(".look-title");
    expect(text(".look-tip")).toEqual([]);
});

it("lists the latest of a year's day's runs and sums all of them", async () => {
    const day = Array.from({ length: 10 }, (_, hour) => run(`2026-03-10T${String(hour + 8).padStart(2, "0")}:00`, 30));
    const { click, text } = await card({ pump: day }, { period: "year" });
    await click(".mark");
    expect(text(".look-tip b")).toEqual(["Tue, 3/10, 10 runs"]);
    expect(text(".look-tip tr")).toHaveLength(8);
    expect(text(".look-tip td")[0]).toBe("12:00–12:30");
    expect(text(".look-tip .more")).toEqual(["and 2 earlier", "15.0 kWh, €2.00 in total"]);
});

it("steps back only as far as there are runs", async () => {
    const { all, text, click } = await card({ washer: [run("2026-02-10T10:00", 60)] });
    const disabled = () => all(".step button").map((button) => (button as HTMLButtonElement).disabled);
    expect(disabled()).toEqual([false, true]);
    await click(".step button");
    expect(text(".step span")).toEqual(["February"]);
    expect(disabled()).toEqual([true, false]);
});

it("reads only the open device's runs, and again when one is recorded", async () => {
    const { element, calls, click, settle } = await card({ washer: [run("2026-03-17T08:00", 30)], dryer: [] });
    const read = () => calls.filter((call) => call.type === "run_cycle_planner/calendar").map((call) => call.entry_id);
    expect(calls[0]).toEqual({ type: "run_cycle_planner/devices", unplanned: true });
    expect(read()).toEqual(["washer"]);
    await click(".look-segment", 1);
    expect(read()).toEqual(["washer", "dryer"]);
    element.hass = { ...element.hass!, states: { "light.lamp": { state: "on" } } } as unknown as HomeAssistant;
    await settle();
    expect(read()).toHaveLength(2);
    element.hass = { ...element.hass!, states: { "sensor.count": { state: "2" } } } as unknown as HomeAssistant;
    await settle();
    expect(read()).toEqual(["washer", "dryer", "dryer"]);
    vi.advanceTimersByTime(5 * 60_000);
    await settle();
    expect(read()).toEqual(["washer", "dryer", "dryer", "dryer"]);
    // What has changed in the meantime is read when the device is opened again.
    await click(".look-segment", 0);
    expect(read().at(-1)).toBe("washer");
});

it("drops an answer that a later one has overtaken", async () => {
    const { element, text, settle } = await card({ washer: [] });
    const answers: ((data: CalendarData) => void)[] = [];
    element.hass = { ...element.hass!, callWS: () => new Promise((resolve) => answers.push(resolve as never)) } as HomeAssistant;
    const reading = element as unknown as { read: (id: string) => Promise<void> };
    void reading.read("washer");
    void reading.read("washer");
    const data = (runs: CalendarRun[]) => ({ currency: "EUR", run_count: null, runs });
    answers[1]!(data([run("2026-03-16T08:00", 30), run("2026-03-17T08:00", 30)]));
    answers[0]!(data([run("2026-03-16T08:00", 30)]));
    await settle();
    expect(text(".tile b")[0]).toBe("2");
});

it("goes on in the next week with a run that began in the last one, which counts it", async () => {
    // From Sunday 15 March 23:00 to Monday 1:00 in Helsinki.
    const { all, click, text } = await card({ washer: [run("2026-03-15T21:00", 120)] }, { period: "week" });
    expect(all(".mark").map((mark) => mark.getAttribute("style"))).toEqual([expect.stringContaining("width: max(4.17%, var(--dot))")]);
    expect(text(".tile b")[0]).toBe("0");
    await click(".mark");
    expect(text(".look-tip b")).toEqual(["Sun, 3/15 at 23:00–01:00"]);
    await click(".step button");
    expect(all(".mark")).toHaveLength(1);
    expect(text(".tile b")[0]).toBe("1");
});

it("puts runs on their days and tells their lengths over the change to summer time", async () => {
    vi.setSystemTime(Date.parse("2026-03-31T10:00:00Z"));
    // The clock goes from 3 to 4 during the first one.
    const { all, text } = await card({ washer: [run("2026-03-29T00:30", 60), run("2026-03-29T21:30", 30)] });
    expect(all(".mark").map((mark) => mark.getAttribute("aria-label"))).toEqual(["Sun, 3/29 at 02:30–04:30", "Mon, 3/30 at 00:30–01:00"]);
    expect(text(".tile b")[1]).toBe("1.5 h");
});

it("has the number of a day's runs when they don't fit as dots", async () => {
    const day = Array.from({ length: 11 }, (_, hour) => run(`2026-03-10T${String(hour + 6).padStart(2, "0")}:00`, 30));
    const { text, click } = await card({ pump: day });
    expect(text(".mark")).toEqual(["11"]);
    await click(".mark");
    expect(text(".look-tip b")).toEqual(["Tue, 3/10, 11 runs"]);
});

it("averages costs and water over the runs that have them", async () => {
    const runs = [run("2026-03-16T08:00", 30, { water: 10 }), run("2026-03-17T08:00", 30, { cost: null })];
    const { text } = await card({ washer: runs });
    expect(text(".tile b").slice(2)).toEqual(["3.0 kWh", "20 c", "10 L"]);
    expect(text(".tile .detail").slice(2)).toEqual(["1.50/run", "20 c/run", "10 L/run"]);
});

it("keeps the minus of a negative cost with its number", async () => {
    const { text } = await card({ washer: [run("2026-03-17T08:00", 30, { cost: -0.05 })] });
    expect(text(".tile b")[3]).toBe("-5.0 c");
    expect(text(".tile b i")).not.toContain("-");
    const dear = await card({ washer: [run("2026-03-17T08:00", 30, { cost: -1.5 })] });
    expect(dear.text(".tile b")[3]).toBe("-€1.50");
    expect(dear.text(".tile b i").at(-1)).toBe("€");
});

it("refuses an option it doesn't know", async () => {
    const element = document.createElement("run-calendar-card");
    expect(() => element.setConfig({ type: "", period: "day" as never, calendar_rows: 9 })).toThrow("period, calendar_rows");
});

it("keeps a pinned popup until its mark is pressed again or Esc", async () => {
    const { all, click, text, settle } = await card({ washer: [run("2026-03-16T08:00", 30), run("2026-03-17T08:00", 60)] });
    const hover = async (index: number) => {
        all(".mark")[index]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
        await settle();
    };
    const [first, second] = ["Mon, 3/16 at 10:00–10:30", "Tue, 3/17 at 10:00–11:00"];
    await hover(0);
    expect(text(".look-tip b")).toEqual([first]);
    await hover(1);
    expect(text(".look-tip b")).toEqual([second]);
    await click(".mark", 1);
    await hover(0);
    expect(text(".look-tip b")).toEqual([second]);
    await click(".mark", 1);
    expect(text(".look-tip b")).toEqual([]);
    await click(".mark", 0);
    all(".mark")[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    await settle();
    expect(text(".look-tip b")).toEqual([]);
});

it("has one mark in the tab order and goes through the rest with the arrow keys", async () => {
    const { element, all, settle } = await card({ washer: [16, 17, 18].map((day) => run(`2026-03-${day}T08:00`, 30)) });
    const press = async (key: string) => {
        const focused = element.shadowRoot!.activeElement!;
        focused.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        await settle();
        return all(".mark").indexOf(element.shadowRoot!.activeElement as HTMLElement);
    };
    expect(all(".mark").map((mark) => mark.tabIndex)).toEqual([-1, -1, 0]);
    all(".mark")[2]!.focus();
    expect([await press("ArrowLeft"), await press("Home"), await press("ArrowLeft"), await press("End")]).toEqual([1, 0, 0, 2]);
});

it("shows the tiles' numbers in the language's own digits", async () => {
    const { element, text, settle } = await card({ washer: [run("2026-03-17T08:00", 30)] });
    element.hass = { ...element.hass!, locale: { ...element.hass!.locale!, language: "bn" } } as HomeAssistant;
    await settle();
    expect(text(".tile b")[2]).toBe("১.৫ kWh");
});
