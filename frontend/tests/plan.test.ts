import { describe, expect, it } from "vitest";

import { HOUR, MINUTE, SLOT, binned, cheapestStart, curveCost, heldStart, knownUntil, planRange, priceColor } from "../src/plan";
import type { Range } from "../src/plan";

const FIRST = Date.parse("2026-01-10T12:00:00Z");
const NOW = FIRST + 5 * MINUTE;
const HOUR_CURVE = Array<number>(60).fill(1000 / 60);
const prices = (...values: number[]) => new Map(values.map((value, index) => [FIRST + index * SLOT, value]));
const hours = (from: number, to: number): Range => [FIRST + from * HOUR, FIRST + to * HOUR];

// The same cases as in the integration's tests/test_planner.py, as the card and the sensors have to agree.
describe("the cheapest start", () => {
    it("needs every price for a cost", () => {
        expect(curveCost(HOUR_CURVE, FIRST, prices(10, 10, 20, 20))).toBeCloseTo(15);
        expect(curveCost(HOUR_CURVE, FIRST, prices(10, 10, 20))).toBeUndefined();
    });

    it("puts the load in the cheap quarter, wherever in the program it is", () => {
        const start = [...Array<number>(15).fill(50), ...Array<number>(45).fill(1)];
        expect(cheapestStart(start, [NOW, FIRST + 11 * SLOT], prices(10, 10, 10, 2, 30, 30, 30, 9, 9, 9, 9))).toBe(FIRST + 3 * SLOT);
        const middle = [...Array<number>(20).fill(1), ...Array<number>(15).fill(50), ...Array<number>(25).fill(1)];
        const day = prices(...Array<number>(6).fill(20), 2, ...Array<number>(6).fill(20));
        expect(cheapestStart(middle, [NOW, FIRST + 13 * SLOT], day)).toBe(FIRST + 6 * SLOT - 20 * MINUTE);
    });

    it("looks for the lowest price below zero too", () => {
        const day = prices(5, 5, 5, 5, -2, -4, -4, -2, 5, 5);
        expect(cheapestStart(HOUR_CURVE, [NOW, FIRST + 10 * SLOT], day)).toBe(FIRST + 4 * SLOT);
        expect(curveCost(HOUR_CURVE, FIRST + 4 * SLOT, day)).toBeCloseTo(-3);
    });

    it("is now when nothing is cheaper later, and stays in the range", () => {
        const day = prices(...Array<number>(8).fill(20), ...Array<number>(4).fill(5));
        expect(cheapestStart(HOUR_CURVE, [NOW, FIRST + 12 * SLOT], day)).toBe(FIRST + 2 * HOUR);
        expect(cheapestStart(HOUR_CURVE, [NOW, FIRST + 2 * HOUR], day)).toBe(NOW);
        expect(cheapestStart(HOUR_CURVE, [NOW, FIRST + HOUR], day)).toBeUndefined();
    });

    it("knows the prices up to the first gap", () => {
        const day = prices(1, 2, 3, 4);
        expect(knownUntil(day, NOW)).toBe(FIRST + HOUR);
        day.delete(FIRST + 2 * SLOT);
        expect(knownUntil(day, NOW)).toBe(FIRST + 2 * SLOT);
        expect(knownUntil(new Map(), NOW)).toBe(NOW);
    });
});

describe("the range", () => {
    const known = FIRST + 36 * HOUR;
    const daily = [hours(-4, 4), hours(20, 28), hours(44, 52)];

    it("is all known prices without a default or an own one", () => {
        expect(planRange(HOUR, NOW, known, [])).toEqual({ range: [NOW, known] });
        expect(planRange(HOUR, NOW, NOW + HOUR / 2, [])).toEqual({ range: [NOW, NOW + HOUR / 2], problem: "prices" });
    });

    it("is what is left of the default one, and the user decides when that is too short", () => {
        expect(planRange(HOUR, NOW, known, daily)).toEqual({ range: [NOW, FIRST + 4 * HOUR] });
        const late = FIRST + 3.5 * HOUR;
        expect(planRange(HOUR, late, known, daily)).toEqual({
            range: [late, FIRST + 4 * HOUR],
            problem: "short",
            next: hours(20, 28),
            stretch: [late, late + HOUR],
        });
        expect(planRange(HOUR, FIRST + 5 * HOUR, known, daily).range).toEqual(hours(20, 28));
    });

    it("waits for the prices of the default one", () => {
        const end = FIRST + 12 * HOUR;
        const now = FIRST + 5 * HOUR;
        expect(planRange(HOUR, now, end, daily)).toEqual({ range: [now, end], problem: "prices", all: [now, end] });
    });

    it("is the user's own until it is over", () => {
        expect(planRange(HOUR, NOW, known, daily, hours(-1, 3))).toEqual({ range: [NOW, FIRST + 3 * HOUR] });
        expect(planRange(3 * HOUR, NOW, known, [], hours(34, 36)).stretch).toEqual(hours(33, 36));
        expect(planRange(HOUR, FIRST + 4.5 * HOUR, known, daily, hours(1, 4)).range).toEqual(hours(20, 28));
    });

    it("holds a start picked by hand", () => {
        expect(heldStart(FIRST + 62 * MINUTE, HOUR, hours(0, 4))).toBe(FIRST + HOUR);
        expect(heldStart(FIRST + 5 * HOUR, HOUR, hours(0, 4))).toBe(FIRST + 3 * HOUR);
    });
});

it("draws a curve in means", () => {
    expect(binned([1, 3, 5, 7, 9], 2)).toEqual([2, 6, 9]);
});

it("doesn't call a flat day dear", () => {
    expect(priceColor(10.5, { least: 10, most: 10.5 })).toContain("--warning-color, #ffa600) 20%");
    expect(priceColor(20, { least: 10, most: 20 })).toContain("--error-color, #db4437) 100%");
    expect(priceColor(12, { low: 10, high: 15, least: 0, most: 0 })).toContain("warning");
    expect(priceColor(0, { least: 0, most: 0 })).toContain("--warning-color, #ffa600) 0%");
});
