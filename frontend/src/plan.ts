/** When starting a program is cheapest. The integration's planner.py works it out the same way for its sensors. */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
/** The time one price is for. */
export const SLOT = 15 * MINUTE;
/** Starts are tried this often. */
export const STEP = 5 * MINUTE;

/** Prices per kilowatt-hour by the start of their quarter. */
export type Prices = ReadonlyMap<number, number>;
export type Range = [number, number];

export const slotOf = (at: number) => Math.floor(at / SLOT) * SLOT;
export const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value));

/** The end of the prices known without a gap from now on. */
export function knownUntil(prices: Prices, now: number): number {
    let slot = slotOf(now);
    while (prices.has(slot)) {
        slot += SLOT;
    }
    return Math.max(slot, now);
}

/** What a run costs, or nothing if any of its time has no price. The curve is the energy of each minute in watt-hours. */
export function curveCost(curve: readonly number[], start: number, prices: Prices): number | undefined {
    let total = 0;
    for (let index = 0, slot = slotOf(start); index < curve.length; slot += SLOT) {
        const price = prices.get(slot);
        if (price === undefined) {
            return undefined;
        }
        // A minute belongs to the quarter it starts in.
        const next = Math.ceil((slot + SLOT - start) / MINUTE);
        for (; index < Math.min(next, curve.length); index++) {
            total += (curve[index]! / 1000) * price;
        }
    }
    return total;
}

/** The cheapest start whose whole run fits in the range, the earliest of equals. */
export function cheapestStart(curve: readonly number[], [from, to]: Range, prices: Prices): number | undefined {
    let best: { start: number; cost: number } | undefined;
    for (let start = from; start + curve.length * MINUTE <= to; start = Math.floor(start / STEP) * STEP + STEP) {
        const cost = curveCost(curve, start, prices);
        if (cost !== undefined && (!best || cost < best.cost - 1e-9)) {
            best = { start, cost };
        }
    }
    return best?.start;
}

export interface RangePlan {
    range: Range;
    /** The program is longer than the range, or the prices of the range or of the whole program aren't known yet. */
    problem?: "short" | "prices";
    /** What the user can do about it: the default range's next day, a longer range, or all known prices. */
    next?: Range;
    stretch?: Range;
    all?: Range;
}

/**
 * The range a start is looked for in: the user's own, the device's default one, or all known prices. What doesn't fit is
 * told with what could be done about it, and never moved by itself.
 */
export function planRange(length: number, now: number, known: number, defaults: readonly Range[], own?: Range): RangePlan {
    const fits = ([from, to]: Range) => to - from >= length;
    const all: Range = [now, known];
    if (own && Math.min(own[1], known) > now) {
        const range: Range = [Math.max(own[0], now), Math.min(own[1], known)];
        const [from, to] = range;
        const later: Range = [from, from + length];
        const earlier: Range = [to - length, to];
        return fits(range)
            ? { range }
            : { range, problem: "short", stretch: later[1] <= known ? later : earlier[0] >= now ? earlier : undefined };
    }
    const [first, second] = defaults.filter(([, to]) => to > now);
    if (!first) {
        return fits(all) ? { range: all } : { range: all, problem: "prices" };
    }
    const range: Range = [Math.max(first[0], now), Math.min(first[1], known)];
    if (fits(range)) {
        return { range };
    }
    if (first[1] > known) {
        return { range: all, problem: "prices", all: fits(all) ? all : undefined };
    }
    const next: Range | undefined = second && [second[0], Math.min(second[1], known)];
    const stretch: Range = [range[0], range[0] + length];
    return { range, problem: "short", next: next && fits(next) ? next : undefined, stretch: stretch[1] <= known ? stretch : undefined };
}

/** A start moved to a full five minutes, with its whole run in the range. */
export function heldStart(start: number, length: number, [from, to]: Range): number {
    return clamp(Math.round(start / STEP) * STEP, from, Math.max(from, to - length));
}

/** A curve fitted to that many minutes, at the same power. */
export function fitted(curve: readonly number[], minutes: number): number[] {
    return Array.from({ length: minutes }, (_, index) => curve[Math.floor((index * curve.length) / minutes)] ?? 0);
}

/** A curve as means of that many minutes, for drawing. */
export function binned(curve: readonly number[], size: number): number[] {
    return Array.from({ length: Math.ceil(curve.length / size) }, (_, index) => {
        const part = curve.slice(index * size, (index + 1) * size);
        return part.reduce((sum, energy) => sum + energy, 0) / part.length;
    });
}

export interface PriceScale {
    low?: number;
    high?: number;
    /** The cheapest and the dearest known price from now on. */
    least: number;
    most: number;
}

/**
 * A price's colour. With limits it is cheap, between or dear. Without them it slides from the cheapest known price to the
 * dearest, but a price is fully dear only from half above the cheapest, so that a flat day doesn't look dear.
 */
export function priceColor(price: number, { low, high, least, most }: PriceScale): string {
    const [cheap, middle, dear] = ["var(--success-color, #43a047)", "var(--warning-color, #ffa600)", "var(--error-color, #db4437)"];
    if (low !== undefined || high !== undefined) {
        return high !== undefined && price >= high ? dear : low !== undefined && price >= low ? middle : cheap;
    }
    const share = clamp((price - least) / (Math.max(most - least, Math.abs(least) / 2) || 1), 0, 1);
    const mix = (from: string, to: string, part: number) => `color-mix(in srgb, ${to} ${Math.round(part * 100)}%, ${from})`;
    return share < 0.5 ? mix(cheap, middle, share * 2) : mix(middle, dear, share * 2 - 1);
}
