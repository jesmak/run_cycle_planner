/** What the integration hands over, and the card's configuration. */
import type { Period } from "./calendar";
import { wholeRows } from "./list-size";

export interface DeviceName {
    entry_id: string;
    name: string;
    icon: string | null;
}

export interface Program {
    id: string;
    name: string;
    /** The energy of each minute, in watt-hours. */
    curve: number[];
}

export interface RunUnderWay {
    start: string;
    /** When the device itself says that it ends. */
    end: string | null;
    program: string | null;
    program_name: string | null;
    /** The program that the run looks like so far, when it has none. */
    guessed: string | null;
    cost: number | null;
    energy: number;
    curve: number[];
    /** In litres. */
    water: number | null;
}

/** A device's data. Prices and costs are in the currency. */
export interface DeviceData extends DeviceName {
    entities: Record<string, string>;
    currency: string;
    priced: boolean;
    prices: [string, number][];
    /** The default range on its next days, the one under way first. */
    ranges: [string, string][];
    programs: Program[];
    program: string | null;
    reports_program: boolean;
    /** The power sensor, whose reading is shown during a run. */
    power: string;
    /** The entities whose states are shown during a run, and the ones that warn when they are on. */
    shown: string[];
    warnings: string[];
    runs: number;
    /** Whether there are programs, but all their runs are ignored. */
    runs_ignored: boolean;
    run: RunUnderWay | null;
}

export interface Run {
    id: string;
    start: string;
    end: string;
    energy: number;
    cost: number | null;
    program: string | null;
    ignored: boolean;
    curve: number[];
    water: number | null;
}

export interface History {
    runs: Run[];
    /** The ignored runs aren't in `runs`. */
    programs: { id: string; name: string; runs: number; ignored: number }[];
}

/** A run in the calendar. The cost is in the currency and the water in litres. */
export interface CalendarRun {
    id: string;
    start: string;
    end: string;
    energy: number;
    cost: number | null;
    /** The program's name. */
    program: string | null;
    water: number | null;
}

export interface CalendarData {
    currency: string;
    /** The sensor that changes when a run is recorded. */
    run_count: string | null;
    runs: CalendarRun[];
}

export const LAYOUTS = ["full", "line"] as const;
export type Layout = (typeof LAYOUTS)[number];
/** A line's height, one row. */
const LINE = 56;

export const SELECTORS = ["list", "segments", "menu"] as const;
export type Selector = (typeof SELECTORS)[number];

/** More segments than this don't fit in a card of 320 px. */
export const MAX_SEGMENTS = 8;

export const CHART_ROWS = [1, 2, 3, 4];
export const DEFAULT_CHART_ROWS = 2;

export interface RunCycleCardConfig {
    type: string;
    /** The line is one device in one row, which opens the whole card. */
    layout?: Layout;
    title?: string;
    /** How one of several devices is chosen. */
    selector?: Selector;
    /** The devices shown, by their config entries. All by default. */
    devices?: string[];
    /** The list's greatest height in rows. Without it the list is as high as its devices. */
    list_rows?: number;
    chart_rows?: number;
    /** The price from which it isn't cheap any more, and the one from which it is dear, as the card shows prices. */
    price_low?: number;
    price_high?: number;
    [key: string]: unknown;
}

/** How the devices are chosen on a card with that many of them. */
export function selectorOf(config: RunCycleCardConfig, devices: number): Selector | undefined {
    if (devices < 2) {
        return undefined;
    }
    const selector = config.selector ?? "list";
    return selector === "segments" && devices > MAX_SEGMENTS ? "list" : selector;
}

/** The card's parts in pixels. The card's edges are its padding and border, as they are on a card of 400 px or more. */
export const GAP = 12;
const EDGES = 2 * 16 + 2 * 1;
const HEADER = 46;
export const PILLS = 26;
export const ADVICE = 146;
export const SLIDER = 38;
const SEGMENTS = 28;
/** A device's row with the rule over it. */
export const ROW = 49;
const ROW_STEP = 64;

/** What the list of the other devices takes. */
export function listHeight(config: RunCycleCardConfig, devices: number): number {
    const content = Math.max(devices - 1, 0) * ROW;
    return config.list_rows ? Math.min(content, config.list_rows * ROW_STEP - GAP) : content;
}

/** The card's height, by its settings and how many devices it has, and the same whatever they are doing. */
export function cardHeight(config: RunCycleCardConfig, devices: number): number {
    if (config.layout === "line") {
        return LINE;
    }
    const selector = selectorOf(config, devices);
    const chart = (config.chart_rows ?? DEFAULT_CHART_ROWS) * ROW_STEP - GAP;
    const chooser = selector === "list" ? GAP + listHeight(config, devices) : selector === "segments" ? GAP + SEGMENTS : 0;
    return wholeRows(EDGES + HEADER + PILLS + ADVICE + chart + SLIDER + 4 * GAP + chooser);
}

export const CALENDAR_ROWS = [4, 5, 6];
export const DEFAULT_CALENDAR_ROWS = 4;

export interface RunCalendarCardConfig {
    type: string;
    /** The devices shown, by their config entries. All by default. */
    devices?: string[];
    /** The period the card opens with. */
    period?: Period;
    /** The calendar's height with its axis. It has what the card's whole rows and the tiles leave, too. */
    calendar_rows?: number;
    [key: string]: unknown;
}

const TITLE = 32;
/** A tile of the calendar card, which has a line under its value. On a narrow card they are on two lines. */
export const CALENDAR_TILE = 76;

/** The calendar card's height, the same with one device and several. The row of devices takes its room from the calendar. */
export function calendarHeight(config: RunCalendarCardConfig): number {
    const calendar = (config.calendar_rows ?? DEFAULT_CALENDAR_ROWS) * ROW_STEP - GAP;
    return wholeRows(EDGES + TITLE + SEGMENTS + calendar + 2 * CALENDAR_TILE + 8 + 3 * GAP);
}
