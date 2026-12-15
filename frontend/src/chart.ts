/** The drawings: prices with a program's curve over them, the range slider's track, and a row's small curve. */
import { nothing, svg } from "lit";
import type { SVGTemplateResult, TemplateResult } from "lit";
import { html } from "lit";

import { HOUR, MINUTE, SLOT, binned, clamp, slotOf } from "./plan";
import type { Prices, Range } from "./plan";
import { decimals, niceUp } from "./scale";

const WIDTH = 1000;
const HEIGHT = 180;
/** A curve is drawn in at most this many steps, each of whole minutes. */
const STEPS = 60;
/** What stays free over the highest price, for the plate with the run's times. */
const HEADROOM = 1.22;
/** The grid's hours, the closest that fit being used. */
const GRID = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 12];

export interface ChartInput {
    range: Range;
    prices: Prices;
    color: (price: number) => string;
    /** The price limits and the colour that starts at each. */
    limits: { price: number; color: string }[];
    unit: string;
    curve?: readonly number[];
    start?: number;
    /** The run is under way, and this is now. */
    now?: number;
    /** The range being dragged, while the chart keeps its own. */
    dragged?: Range;
    narrow: boolean;
    number: (value: number, digits: number) => string;
    clock: (at: number) => string;
    /** A full hour as the axis has it. */
    hour: (at: number) => string;
    /** The minutes since midnight in Home Assistant's time zone. */
    minuteOfDay: (at: number) => number;
    weekday: (at: number) => string;
}

const line = (x1: number, x2: number, y1: number, y2: number, kind: string, style = "") =>
    svg`<line class=${kind} x1=${x1} x2=${x2} y1=${y1} y2=${y2} style=${style} vector-effect="non-scaling-stroke"></line>`;

const bar = (x: number, width: number, y: number, height: number, kind: string, fill = "") =>
    svg`<rect class=${kind} x=${x} width=${Math.max(width, 0)} y=${y} height=${Math.max(height, 0)} style=${fill && `fill: ${fill}`}></rect>`;

/** The chart's plot and axis. The plot's handlers and role are the card's, on the element around it. */
export function chart(input: ChartInput): { plot: TemplateResult; axis: TemplateResult } {
    const { range, prices, color, limits, unit, curve, start, now, dragged, narrow, number, clock, hour, minuteOfDay, weekday } = input;
    const [from, to] = range;
    const x = (at: number) => ((at - from) / (to - from)) * WIDTH;

    const slots: [number, number][] = [];
    for (let slot = slotOf(from); slot < to; slot += SLOT) {
        const price = prices.get(slot);
        if (price !== undefined) {
            slots.push([slot, price]);
        }
    }
    const most = Math.max(0, ...slots.map(([, price]) => price));
    const least = Math.min(0, ...slots.map(([, price]) => price));
    const top = (most || (least ? 0 : 1)) * HEADROOM;
    const y = (price: number) => ((top - price) / (top - least)) * HEIGHT;
    const step = niceUp((top - least) / 4);

    const end = start === undefined || !curve ? undefined : start + curve.length * MINUTE;
    const running = now !== undefined;
    const bars = slots.map(([slot, price]) => {
        const under = start !== undefined && end !== undefined && slot >= slotOf(start) && slot < end;
        const width = x(slot + SLOT) - x(slot);
        const gap = Math.min(width * 0.18, 3);
        return svg`${bar(x(slot) + gap / 2, width - gap, Math.min(y(price), y(0)), Math.abs(y(price) - y(0)), under ? "price under" : "price", color(price))}`;
    });

    const hours = (to - from) / HOUR;
    const every = (GRID.find((size) => hours / size <= (narrow ? 5 : 8)) ?? 12) * 60;
    const grid: SVGTemplateResult[] = [];
    const labels: TemplateResult[] = [];
    for (let at = Math.ceil(from / SLOT) * SLOT; at < to; at += SLOT) {
        const minute = minuteOfDay(at);
        if (minute % every || at === from) {
            continue;
        }
        grid.push(line(x(at), x(at), 0, HEIGHT, "grid"));
        const share = x(at) / WIDTH;
        if (share > 0.03 && share < 0.97) {
            const label = minute === 0 ? weekday(at) : every < 60 ? clock(at) : hour(at);
            labels.push(html`<span style="left: ${share * 100}%">${label}</span>`);
        }
    }

    const ticks: number[] = [];
    for (let tick = Math.ceil(least / step) * step; slots.length && tick < top * 0.93; tick += step) {
        if (Math.abs(tick) > step / 2) {
            ticks.push(tick);
        }
    }
    const digits = decimals(step);

    let drawn: SVGTemplateResult | typeof nothing = nothing;
    if (curve && start !== undefined && end !== undefined) {
        const size = Math.max(1, Math.ceil(curve.length / STEPS));
        const steps = binned(curve, size);
        const highest = Math.max(...steps) || 1;
        const height = (energy: number) => (energy / highest) * (HEIGHT - 40) + 2;
        const at = (index: number) => x(Math.min(start + index * size * MINUTE, end));
        const outline = (first: number, last: number) =>
            steps
                .slice(first, last)
                .map((energy, index) => `L${at(first + index)} ${HEIGHT - height(energy)}H${at(first + index + 1)}`)
                .join("");
        // Steps of one colour are one shape, as a hairline would show between two.
        const parts: { first: number; last: number; fill: string; kind: string }[] = [];
        steps.forEach((_, index) => {
            const moment = start + index * size * MINUTE;
            const price = prices.get(slotOf(moment));
            const fill = price === undefined ? "var(--secondary-text-color)" : color(price);
            const kind = running && moment >= now ? "load ahead" : "load";
            const part = parts[parts.length - 1];
            if (part?.fill === fill && part.kind === kind) {
                part.last = index + 1;
            } else {
                parts.push({ first: index, last: index + 1, fill, kind });
            }
        });
        // Where the curve is narrow, its outline would cover it.
        const room = ((size * MINUTE) / (to - from)) * (narrow ? 290 : 466);
        drawn = svg`${bar(x(start), x(end) - x(start), 0, HEIGHT, "lit")}
            ${parts.map(
                ({ first, last, fill, kind }) =>
                    svg`<path class=${kind} style="fill: ${fill}" d=${`M${at(first)} ${HEIGHT}${outline(first, last)}V${HEIGHT}Z`}></path>`,
            )}
            ${
                room > 2.5
                    ? svg`<path class="outline" d=${`M${x(start)} ${HEIGHT}${outline(0, steps.length)}V${HEIGHT}`} vector-effect="non-scaling-stroke"></path>`
                    : nothing
            }`;
    }
    const shade = (a: number, b: number) => (b > a ? bar(x(a), x(b) - x(a), 0, HEIGHT, "left-out") : nothing);
    const handle = (at: number) => (at > from && at < to ? line(x(at), x(at), 0, HEIGHT, "handle") : nothing);
    const middle = start === undefined || end === undefined ? 0 : clamp((x(start) + x(end)) / 20, narrow ? 32 : 20, narrow ? 82 : 88);

    return {
        plot: html`<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
                ${svg`${bars}${grid}${ticks.map((tick) => line(0, WIDTH, y(tick), y(tick), "grid"))}
                ${least < 0 ? line(0, WIDTH, y(0), y(0), "zero") : nothing}
                ${limits.filter(({ price }) => price < top && price > least).map((limit) => line(0, WIDTH, y(limit.price), y(limit.price), "limit", `stroke: ${limit.color}`))}
                ${drawn} ${running ? line(x(now), x(now), 0, HEIGHT, "handle") : nothing}
                ${dragged ? [shade(from, Math.min(dragged[0], to)), shade(Math.max(dragged[1], from), to), handle(dragged[0]), handle(dragged[1])] : nothing}`}
            </svg>
            ${ticks.map(
                (tick, index) =>
                    html`<span class="look-plate" style="left: 3px; top: calc(${(y(tick) / HEIGHT) * 100}% - 8px)"
                        >${number(tick, digits)}${index === ticks.length - 1 ? ` ${unit}` : nothing}</span
                    >`,
            )}
            ${start === undefined || end === undefined ? nothing : html`<span class="look-plate times" style="left: ${middle}%">${clock(start)}–${clock(end)}</span>`}`,
        axis: html`<div class="axis" aria-hidden="true">${labels}</div>`,
    };
}

/** The prices as the slider's track, dimmed outside the range. */
export function track([from, to]: Range, [first, last]: Range, prices: Prices, color: (price: number) => string): string {
    const share = (at: number) => `${(clamp((at - first) / (last - first), 0, 1) * 100).toFixed(2)}%`;
    const stops: string[] = [];
    for (let slot = slotOf(first); slot < last; slot += SLOT) {
        const price = prices.get(slot);
        const fill = price === undefined ? "var(--secondary-text-color)" : color(price);
        const lit = slot + SLOT > from && slot < to;
        stops.push(`color-mix(in srgb, ${fill} ${lit ? 80 : 22}%, transparent) ${share(slot)} ${share(slot + SLOT)}`);
    }
    return stops.length ? `linear-gradient(to right, ${stops.join(", ")})` : "none";
}

/** A program's curve beside its name. */
export function smallCurve(curve: readonly number[]): TemplateResult | typeof nothing {
    if (!curve.length) {
        return html`<span class="small-curve"></span>`;
    }
    const steps = binned(curve, Math.max(1, Math.ceil(curve.length / 32)));
    const highest = Math.max(...steps) || 1;
    const path = steps.map((energy, index) => `L${index} ${26 - Math.max(1, (energy / highest) * 26)}H${index + 1}`).join("");
    return html`<svg class="small-curve" viewBox="0 0 ${steps.length} 26" preserveAspectRatio="none" aria-hidden="true">
        ${svg`<path d=${`M0 26${path}V26Z`}></path>`}
    </svg>`;
}
