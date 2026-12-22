import { expect, it } from "vitest";

import { dayOf, firstWeekday, nearest, partOn, rate, span, weekdayOf } from "../src/calendar";
import type { PlacedRun } from "../src/calendar";

const day = dayOf;

it("starts the week on the user's day or the language's", () => {
    expect(["saturday", "sunday", "monday"].map((chosen) => firstWeekday(chosen, "fi"))).toEqual([6, 0, 1]);
    expect([firstWeekday("language", "en-US"), firstWeekday(undefined, "fi")]).toEqual([0, 1]);
    expect(weekdayOf(day("2026-03-15"))).toBe(0);
    // Sunday the 15th is the week's last day, or its first.
    expect(span("week", 0, day("2026-03-15"), 1)).toEqual([day("2026-03-09"), day("2026-03-16")]);
    expect(span("week", 0, day("2026-03-15"), 0)).toEqual([day("2026-03-15"), day("2026-03-22")]);
    expect(span("week", -1, day("2026-03-15"), 1)).toEqual([day("2026-03-02"), day("2026-03-09")]);
});

it("goes back over a year's end and a leap day", () => {
    expect(span("month", -2, day("2026-01-31"), 1)).toEqual([day("2025-11-01"), day("2025-12-01")]);
    expect(span("month", -1, day("2028-03-31"), 1)).toEqual([day("2028-02-01"), day("2028-03-01")]);
    expect(span("year", -1, day("2026-06-01"), 1)).toEqual([day("2025-01-01"), day("2026-01-01")]);
});

it("splits a run at midnight", () => {
    const run = (endDay: number, endMinute: number) => ({ day: 10, minute: 1380, endDay, endMinute }) as PlacedRun;
    const parts = (each: PlacedRun) => [9, 10, 11, 12].map((on) => partOn(each, on));
    expect(parts(run(10, 1400))).toEqual([undefined, [1380, 1400], undefined, undefined]);
    expect(parts(run(11, 30))).toEqual([undefined, [1380, 1440], [0, 30], undefined]);
    expect(parts(run(11, 0))).toEqual([undefined, [1380, 1440], undefined, undefined]);
    expect(parts(run(12, 30))).toEqual([undefined, [1380, 1440], [0, 1440], [0, 30]]);
});

it("counts how often only over the days that have been since the first run", () => {
    expect(rate(8, [100, 131], 0, 115)).toEqual({ value: 3.5, per: "week" });
    expect(rate(8, [100, 131], 114, 115)).toEqual({ value: 4, per: "day" });
    expect(rate(7, [100, 107], 0, 200)).toEqual({ value: 1, per: "day" });
    expect(rate(62, [100, 131], 0, 200)).toEqual({ value: 14, per: "week" });
});

it("finds the mark nearest to a press", () => {
    const box = (left: number) => ({ left, right: left + 8, top: 0, bottom: 8 });
    const boxes = [box(0), box(40)];
    expect(nearest(boxes, 4, 4, 24)).toBe(0);
    expect(nearest(boxes, 25, 4, 24)).toBe(1);
    expect(nearest(boxes, 90, 4, 24)).toBeUndefined();
    expect(nearest([], 0, 0, 24)).toBeUndefined();
});
