/** The calendar's days, as whole days since 1970 in Home Assistant's time zone, so no sum of them meets a clock change. */
import type { CalendarRun } from "./types";

export const DAY = 86_400_000;
export const DAY_MINUTES = 1440;

export const PERIODS = ["week", "month", "year"] as const;
export type Period = (typeof PERIODS)[number];

/** A recorded run with its days and the minutes of the day it started and ended at. */
export interface PlacedRun extends CalendarRun {
    from: number;
    to: number;
    day: number;
    minute: number;
    endDay: number;
    endMinute: number;
}

export function dayOf(date: string): number {
    return Date.parse(date) / DAY;
}

/** 0 is Sunday. */
export function weekdayOf(day: number): number {
    return (day + 4) % 7;
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** The week's first day by the user's choice or the language, and Monday in a browser that doesn't know the language's. */
export function firstWeekday(chosen: string | undefined, language: string): number {
    const day = WEEKDAYS.indexOf(chosen ?? "");
    if (day >= 0) {
        return day;
    }
    type WeekInfo = { firstDay: number };
    const locale = new Intl.Locale(language) as Intl.Locale & { getWeekInfo?(): WeekInfo; weekInfo?: WeekInfo };
    return ((locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1) % 7;
}

/** A period's first day and the first one after it, `offset` periods from today's. */
export function span(period: Period, offset: number, today: number, first: number): [number, number] {
    if (period === "week") {
        const from = today - ((weekdayOf(today) - first + 7) % 7) + 7 * offset;
        return [from, from + 7];
    }
    const date = new Date(today * DAY);
    const [year, month] = [date.getUTCFullYear(), date.getUTCMonth()];
    const start = (step: number) =>
        (period === "month" ? Date.UTC(year, month + offset + step, 1) : Date.UTC(year + offset + step, 0, 1)) / DAY;
    return [start(0), start(1)];
}

/** The minutes of a day a run was on, or nothing when it wasn't. */
export function partOn(run: PlacedRun, day: number): [number, number] | undefined {
    const from = day === run.day ? run.minute : 0;
    const to = day === run.endDay ? run.endMinute : DAY_MINUTES;
    // A run that ended at midnight wasn't on during the day that began.
    return day < run.day || day > run.endDay || (day > run.day && to === 0) ? undefined : [from, Math.max(from, to)];
}

/** How often there were runs, over the days that have been and since the first run. Under a week's days it is told by the day. */
export function rate(count: number, [from, to]: [number, number], first: number, today: number): { value: number; per: "day" | "week" } {
    const days = Math.max(Math.min(to, today + 1) - Math.max(from, first), 1);
    return days > 7 ? { value: (count / days) * 7, per: "week" } : { value: count / days, per: "day" };
}

interface Box {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** The box nearest to a point and at most `within` pixels from it, by its index. */
export function nearest(boxes: Box[], x: number, y: number, within: number): number | undefined {
    let best: number | undefined;
    let least = within;
    boxes.forEach((box, index) => {
        const distance = Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
        if (distance < least || (best === undefined && distance <= least)) {
            [best, least] = [index, distance];
        }
    });
    return best;
}
