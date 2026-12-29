/** A dashboard card for the runs that have been: a device's week, month or year, with every run it has recorded. */
import { html, nothing } from "lit";
import type { CSSResultGroup, PropertyValues, TemplateResult } from "lit";
import { state } from "lit/decorators.js";

import "./calendar-editor";
import { DAY, DAY_MINUTES, PERIODS, dayOf, firstWeekday, nearest, partOn, rate, span, weekdayOf } from "./calendar";
import type { Period, PlacedRun } from "./calendar";
import { calendarStyles } from "./calendar-styles";
import { PlannerCard } from "./card-base";
import { DOMAIN } from "./const";
import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { fitSegments, nothingToShow, problem, segments } from "./look";
import { MINUTE } from "./plan";
import { SideScroll } from "./side-scroll";
import { CALENDAR_ROWS, MAX_SEGMENTS, calendarHeight } from "./types";
import type { CalendarData, DeviceName, RunCalendarCardConfig } from "./types";

const TICK_MS = MINUTE;
/** How often the runs are read again besides when one is recorded, for a program named or a run removed since. */
const READ_MS = 5 * MINUTE;
const NARROW_PX = 400;
const DEFAULT_ICON = "mdi:calendar-clock";
const PERIOD_ICONS: Record<Period, string> = {
    week: "mdi:calendar-week",
    month: "mdi:calendar-month",
    year: "mdi:calendar-blank-multiple",
};
const DASH = "–";
/** More runs in a day than this don't fit in a month's square, which then tells their number. */
const MAX_DOTS = 10;
/** More runs in a day than these have smaller and the smallest dots, two rows of which fit in a month of six weeks. */
const [MAX_LARGE_DOTS, MAX_SMALL_DOTS] = [3, 8];
/** The runs of a day that its popup lists. */
const LISTED = 8;
/** How far from a mark a press may land. A year's squares are 8 px wide on a phone. */
const PRESS_PX = 24;
/** The popup's distance from its mark and from the card's edges. */
const TIP = { gap: 8, edge: 6 };

interface Calendar {
    currency: string;
    runCount: string | null;
    runs: PlacedRun[];
}

/** What the popup tells about: a day, or one run on a day. A press pins it. */
interface Tip {
    mark: string;
    pinned: boolean;
}

export class RunCalendarCard extends PlannerCard {
    @state() private config?: RunCalendarCardConfig;
    @state() private names?: DeviceName[];
    @state() private calendars = new Map<string, Calendar>();
    @state() private failed = false;
    @state() private today = 0;
    @state() private chosen?: string;
    @state() private period: Period = "month";
    /** How many periods from the present one. */
    @state() private offset = 0;
    @state() private tip?: Tip;
    @state() private narrow = false;

    private timer?: number;
    private readAt = 0;
    private readonly reads = new Map<string, number>();
    private observed?: Element;
    private readonly resizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.measure());

    public constructor() {
        super();
        new SideScroll(this, () => this.renderRoot?.querySelectorAll<HTMLElement>(".look-side-scroll") ?? []);
    }

    public static getConfigElement(): HTMLElement {
        return document.createElement("run-calendar-card-editor");
    }

    public static getStubConfig(): Record<string, unknown> {
        return {};
    }

    public setConfig(config: RunCalendarCardConfig): void {
        const fail = (key: string, options = "") => new Error(translate(browserLanguage(), `common.${key}`).replace("{options}", options));
        if (!config) {
            throw fail("invalid_configuration");
        }
        // An option left empty in YAML is one left out.
        const set = Object.fromEntries(Object.entries(config).filter(([, value]) => value !== null)) as RunCalendarCardConfig;
        const strange = [
            ...(set.devices === undefined || Array.isArray(set.devices) ? [] : ["devices"]),
            ...(set.period === undefined || PERIODS.includes(set.period) ? [] : ["period"]),
            ...(set.calendar_rows === undefined || CALENDAR_ROWS.includes(set.calendar_rows) ? [] : ["calendar_rows"]),
        ];
        if (strange.length) {
            throw fail("invalid_option", strange.join(", "));
        }
        if (set.period !== this.config?.period || !this.config) {
            this.show(set.period ?? "month");
        }
        this.config = set;
    }

    // ---- The size ----

    /** In units of 50 px, for a masonry view. */
    public getCardSize(): number {
        return Math.ceil(this.height() / 50);
    }

    /** The card has its own height in whole rows, which the layout tab can't change. */
    public getGridOptions(): Record<string, unknown> {
        const rows = (this.height() + 8) / 64;
        return { columns: 12, min_columns: 12, max_columns: 12, rows, min_rows: rows, max_rows: rows };
    }

    private height(): number {
        return calendarHeight(this.config ?? { type: "" });
    }

    // ---- The card's life ----

    public connectedCallback(): void {
        super.connectedCallback();
        this.timer = window.setInterval(() => this.tick(), TICK_MS);
        window.addEventListener("click", this.pressed);
        window.addEventListener("keydown", this.keyed);
        if (this.hasUpdated) {
            this.today = this.dayAt(Date.now());
            void this.readAll();
            // Observed again once it has been drawn.
            this.requestUpdate();
        }
    }

    public disconnectedCallback(): void {
        super.disconnectedCallback();
        window.clearInterval(this.timer);
        window.removeEventListener("click", this.pressed);
        window.removeEventListener("keydown", this.keyed);
        this.tip = undefined;
        this.resizes?.disconnect();
        this.observed = undefined;
    }

    private tick(): void {
        this.today = this.dayAt(Date.now());
        // Without a device to show, the integration may still be starting.
        if (this.failed || !this.open() || Date.now() - this.readAt >= READ_MS) {
            void this.readAll();
        }
    }

    /** Home Assistant hands over a new `hass` on every state change, none of which the card shows. */
    protected shouldUpdate(changed: PropertyValues): boolean {
        const before = changed.get("hass") as HomeAssistant | undefined;
        if (!before || !this.hass) {
            return true;
        }
        const runCount = this.calendars.get(this.open()?.entry_id ?? "")?.runCount;
        if (runCount && before.states[runCount] !== this.hass.states[runCount]) {
            this.readOpen();
        }
        return changed.size > 1 || before.locale !== this.hass.locale || before.config !== this.hass.config;
    }

    protected willUpdate(changed: PropertyValues): void {
        if (changed.has("hass") && this.hass && !this.readAt) {
            this.today = this.dayAt(Date.now());
            void this.readAll();
        } else if (changed.has("config") || changed.has("chosen")) {
            this.readOpen();
        }
    }

    protected updated(): void {
        const card = this.renderRoot.querySelector("ha-card");
        if (card && this.isConnected && card !== this.observed) {
            this.resizes?.disconnect();
            this.resizes?.observe(card, { box: "border-box" });
            this.observed = card;
        }
        // One of the marks is in the tab order, and the arrow keys go through the rest.
        const marks = this.marks();
        const stop = marks.find((mark) => mark.dataset.mark === this.tip?.mark) ?? marks.at(-1);
        for (const mark of marks) {
            mark.tabIndex = mark === stop ? 0 : -1;
        }
        this.measure();
    }

    private measure(): void {
        const card = this.renderRoot.querySelector<HTMLElement>("ha-card");
        if (card?.offsetWidth) {
            this.narrow = card.offsetWidth < NARROW_PX;
            fitSegments(this.renderRoot);
            this.placeTip(card);
        }
    }

    // ---- Reading ----

    /** The devices and the open one's runs. */
    private async readAll(): Promise<void> {
        if (!this.hass?.callWS || !this.isConnected) {
            return;
        }
        this.readAt = Date.now();
        try {
            this.names = await this.hass.callWS<DeviceName[]>({ type: `${DOMAIN}/devices`, unplanned: true });
            this.failed = false;
            this.readOpen();
        } catch {
            // What was read earlier stays in view over a passing failure, such as a restart.
            this.failed = true;
        }
    }

    /** A device opened again shows what was read of it earlier until the answer comes. */
    private readOpen(): void {
        const id = this.open()?.entry_id;
        if (id) {
            void this.read(id);
        }
    }

    private async read(id: string): Promise<void> {
        const read = (this.reads.get(id) ?? 0) + 1;
        this.reads.set(id, read);
        try {
            const data = await this.hass!.callWS!<CalendarData>({ type: `${DOMAIN}/calendar`, entry_id: id });
            // An answer that a later one has overtaken is dropped.
            if (read === this.reads.get(id)) {
                const runs = data.runs.map((run) => this.placed(run));
                this.calendars = new Map(this.calendars).set(id, { currency: data.currency, runCount: data.run_count, runs });
            }
        } catch {
            // Read again at the next tick.
            this.failed = true;
        }
    }

    private placed(run: CalendarData["runs"][number]): PlacedRun {
        const [from, to] = [Date.parse(run.start), Date.parse(run.end)];
        return {
            ...run,
            from,
            to,
            day: this.dayAt(from),
            minute: this.minuteOfDay(from),
            endDay: this.dayAt(to),
            endMinute: this.minuteOfDay(to),
        };
    }

    private dayAt(at: number): number {
        return dayOf(this.date(at));
    }

    // ---- What there is to show ----

    private shown(): DeviceName[] {
        const wanted = this.config?.devices;
        return (this.names ?? []).filter((device) => !wanted || wanted.includes(device.entry_id));
    }

    /** The device that is open, the first one until another is chosen. */
    private open(): DeviceName | undefined {
        const shown = this.shown();
        return shown.find((device) => device.entry_id === this.chosen) ?? shown[0];
    }

    private span(): [number, number] {
        return span(this.period, this.offset, this.today, firstWeekday(this.hass?.locale?.first_weekday, this.language()));
    }

    private show(period: Period): void {
        this.period = period;
        this.offset = 0;
        this.tip = undefined;
    }

    // ---- Drawing ----

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass || !this.config) {
            return nothing;
        }
        const device = this.open();
        return html`<ha-card class=${this.narrow ? "narrow" : ""} style="height: ${this.height()}px">
            ${device ? this.whole(device) : this.names || this.failed ? this.trouble(this.names, this.config.devices ?? []) : nothing}
        </ha-card>`;
    }

    private whole(device: DeviceName): TemplateResult {
        const [from, to] = this.span();
        const calendar = this.calendars.get(device.entry_id);
        const runs = calendar?.runs.filter((run) => run.day >= from && run.day < to) ?? [];
        // A week also has the rest of a run that began before it, which the tiles leave to the week it began in.
        const drawn = this.period === "week" ? (calendar?.runs.filter((run) => run.endDay >= from && run.day < to) ?? []) : runs;
        return html`${this.header(device, from, to, calendar)} ${this.chooser(device)} ${this.periods()}
        ${
            calendar && !calendar.runs.length
                ? this.chart("", nothingToShow("mdi:calendar-blank-outline", this.text("history.no_runs"), { middle: true }))
                : !calendar && this.failed
                  ? this.chart("", problem("unavailable", this.text("history.unavailable")))
                  : this.period === "week"
                    ? this.week(drawn, from)
                    : this.period === "month"
                      ? this.month(runs, from, to)
                      : this.year(runs, from)
        }
        ${this.tiles(runs, [from, to], calendar)} ${calendar ? this.popup(drawn, calendar) : nothing}`;
    }

    private header(device: DeviceName, from: number, to: number, calendar?: Calendar): TemplateResult {
        const step = (by: number) => () => {
            this.offset += by;
            this.tip = undefined;
        };
        const first = calendar?.runs[0]?.day;
        const button = (icon: string, name: string, by: number, disabled: boolean) =>
            html`<button
                type="button"
                class="icon-button"
                title=${this.text(name)}
                aria-label=${this.text(name)}
                ?disabled=${disabled}
                @click=${step(by)}
            >
                <ha-icon icon=${icon}></ha-icon>
            </button>`;
        return html`<div class="look-header">
            <span class="look-disc"><ha-icon icon=${device.icon || DEFAULT_ICON}></ha-icon></span>
            <span class="look-title" title=${device.name}>${device.name}</span>
            <div class="step">
                ${button("mdi:chevron-left", "calendar.previous", -1, first === undefined || first >= from)}
                <span aria-live="polite">${this.periodText(from, to)}</span>
                ${button("mdi:chevron-right", "calendar.next", 1, this.offset >= 0)}
            </div>
        </div>`;
    }

    private chooser(open: DeviceName): TemplateResult | typeof nothing {
        const shown = this.shown();
        const choose = (id: string) => {
            this.chosen = id;
            this.tip = undefined;
        };
        if (shown.length < 2) {
            return nothing;
        }
        if (shown.length > MAX_SEGMENTS) {
            return html`<div class="look-pills look-side-scroll" role="group">
                ${shown.map((device) => this.pill(device.name, device === open, () => choose(device.entry_id)))}
            </div>`;
        }
        const choices = shown.map((device) => ({ value: device.entry_id, name: device.name, icon: device.icon || DEFAULT_ICON }));
        return segments(choices, open.entry_id, choose);
    }

    /** Only the topmost chooser is a segmented control, which this is when there is no row of devices. */
    private periods(): TemplateResult {
        const choices = PERIODS.map((value) => ({ value, name: this.text(`editor.period_${value}`), icon: PERIOD_ICONS[value] }));
        if (this.shown().length < 2) {
            return segments(choices, this.period, (period) => this.show(period));
        }
        return html`<div class="look-pills" role="group">
            ${choices.map(({ value, name }) => this.pill(name, value === this.period, () => this.show(value)))}
        </div>`;
    }

    private pill(name: string, on: boolean, act: () => void): TemplateResult {
        return html`<button type="button" class="look-pill ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} @click=${act}>
            ${name}
        </button>`;
    }

    private chart(period: Period | "", content: unknown, axis: unknown = nothing): TemplateResult {
        return html`<div class="chart ${period}">
            <div
                class="look-plot calendar"
                @click=${this.press}
                @pointerover=${this.hover}
                @pointerleave=${this.leave}
                @focusin=${this.focused}
                @focusout=${this.leave}
                @keydown=${this.arrows}
            >
                ${content}
            </div>
            ${axis}
        </div>`;
    }

    /** A run or a day that the popup tells about. */
    private mark(mark: string, kind: string, label: string, style = "", content: unknown = nothing): TemplateResult {
        const on = this.tip?.mark === mark;
        return html`<button
            type="button"
            class="mark ${kind} ${on && this.tip!.pinned ? "on" : ""}"
            style=${style}
            data-mark=${mark}
            aria-label=${label}
            aria-describedby=${on ? "tip" : nothing}
        >
            ${content}
        </button>`;
    }

    private week(runs: PlacedRun[], from: number): TemplateResult {
        const hours = [0, 6, 12, 18];
        return this.chart(
            "week",
            days(from, from + 7).map((day) => {
                const parts = runs.flatMap((run) => {
                    const part = partOn(run, day);
                    return part ? [{ run, part }] : [];
                });
                return html`<span class=${day === this.today ? "today" : ""}>${this.dayText(day)}</span>
                    <div class="hours">
                        ${parts.map(({ run, part: [start, end] }) =>
                            this.mark(
                                `${day}/${run.id}`,
                                "run",
                                this.when(run),
                                `left: min(${percent(start)}, 100% - var(--dot)); width: max(${percent(end - start)}, var(--dot))`,
                            ),
                        )}
                    </div>`;
            }),
            html`<div class="axis">
                <div class="ticks">
                    ${hours.map(
                        (hour) =>
                            html`<span
                                >${this.twelve() ? this.format(hour * 60 * MINUTE, { timeZone: "UTC", hour: "numeric", hourCycle: "h12" }) : hour}</span
                            >`,
                    )}
                </div>
            </div>`,
        );
    }

    private month(runs: PlacedRun[], from: number, to: number): TemplateResult {
        const first = firstWeekday(this.hass!.locale?.first_weekday, this.language());
        const before = (weekdayOf(from) - first + 7) % 7;
        const byDay = grouped(runs);
        return this.chart(
            "month",
            html`${days(from - before, from - before + 7).map((day) => html`<span class="weekday">${this.on(day, { weekday: "short" })}</span>`)}
            ${days(from, to).map((day) => {
                const own = byDay.get(day) ?? [];
                return html`<div
                    class="day ${day === this.today ? "today" : ""}"
                    style=${day === from ? `grid-column-start: ${before + 1}` : nothing}
                >
                    <span>${new Date(day * DAY).getUTCDate()}</span>
                    <div class="dots ${own.length > MAX_SMALL_DOTS ? "most" : own.length > MAX_LARGE_DOTS ? "many" : ""}">
                        ${
                            own.length > MAX_DOTS
                                ? this.mark(String(day), "count", this.dayLabel(day, own), "", own.length)
                                : own.map((run) => this.mark(`${day}/${run.id}`, "run", this.when(run)))
                        }
                    </div>
                </div>`;
            })}`,
        );
    }

    private year(runs: PlacedRun[], from: number): TemplateResult {
        const byDay = grouped(runs);
        const most = Math.max(...[...byDay.values()].map((own) => own.length), 1);
        const year = new Date(from * DAY).getUTCFullYear();
        return this.chart(
            "year",
            Array.from({ length: 12 }, (_, month) => {
                const [start, end] = [Date.UTC(year, month, 1) / DAY, Date.UTC(year, month + 1, 1) / DAY];
                return html`<span style="grid-column-start: 1">${this.on(start, { month: "short" })}</span> ${days(start, end).map(
                        (day) => {
                            const own = byDay.get(day);
                            // One run a day is still told clearly from none.
                            const strength = own && (most === 1 ? 100 : 35 + (65 * (own.length - 1)) / (most - 1));
                            return own
                                ? this.mark(String(day), "square", this.dayLabel(day, own), `--strength: ${strength!.toFixed(0)}%`)
                                : html`<i class="square ${day > this.today ? "coming" : ""}"></i>`;
                        },
                    )}`;
            }),
            html`<div class="axis">${[1, 10, 20, 30].map((day) => html`<span style="grid-column-start: ${day + 1}">${day}</span>`)}</div>`,
        );
    }

    private tiles(runs: PlacedRun[], [from, to]: [number, number], calendar?: Calendar): TemplateResult {
        const all = calendar?.runs ?? [];
        const often = all.length ? rate(runs.length, [from, to], all[0]!.day, this.today) : undefined;
        const length = sum(runs.map((run) => run.to - run.from));
        const energy = sum(runs.map((run) => run.energy));
        const [costs, waters] = [known(runs, "cost"), known(runs, "water")];
        const perRun = (value: string) => this.text("calendar.per_run", { value });
        const large = (value: number) => this.number(value, value < 99.95 ? 1 : 0);
        const tiles = [
            this.tile(
                this.text("calendar.runs"),
                calendar && this.number(runs.length, 0),
                runs.length && often ? this.text(`calendar.per_${often.per}`, { value: this.number(often.value, 1) }) : undefined,
            ),
            this.tile(
                this.text("calendar.length"),
                runs.length ? `${large(length / (60 * MINUTE))} ${this.text("unit.hour")}` : undefined,
                runs.length ? perRun(this.duration(length / runs.length)) : undefined,
            ),
            this.tile(
                this.text("card.energy"),
                runs.length ? `${large(energy)} kWh` : undefined,
                runs.length ? perRun(this.number(energy / runs.length, 2)) : undefined,
            ),
            // The device's own, not the period's, so that the tiles stay from one period to another.
            ...(known(all, "cost").length
                ? [
                      this.tile(
                          this.text("card.cost"),
                          costs.length ? this.money(sum(costs), calendar!) : undefined,
                          costs.length ? perRun(this.money(sum(costs) / costs.length, calendar!)) : undefined,
                      ),
                  ]
                : []),
            ...(known(all, "water").length
                ? [
                      this.tile(
                          this.text("calendar.water"),
                          waters.length ? this.litres(sum(waters)) : undefined,
                          waters.length ? perRun(this.litres(sum(waters) / waters.length)) : undefined,
                      ),
                  ]
                : []),
        ];
        return html`<div class="fits"><div class="tiles of-${tiles.length}">${tiles}</div></div>`;
    }

    /** A tile with what goes around its number, a unit or a currency's sign, in a smaller text. A minus is the number's. */
    private tile(name: string, value?: string, detail?: string): TemplateResult {
        const [, minus = "", before = "", number = DASH, after = ""] =
            /^([-−]?)(\P{Nd}*?)([-−]?\p{Nd}(?:.*\p{Nd})?)(.*)$/u.exec(value ?? "") ?? [];
        return html`<div class="tile">
            <small title=${name}>${name}</small>
            <b title=${value ?? nothing}
                >${minus}${before ? html`<i>${before}</i>` : nothing}${number}${after ? html`<i>${after}</i>` : nothing}</b
            >
            <small class="detail" title=${detail ?? nothing}>${detail ?? DASH}</small>
        </div>`;
    }

    // ---- The popup ----

    private popup(runs: PlacedRun[], calendar: Calendar): TemplateResult | typeof nothing {
        const [day, id] = (this.tip?.mark ?? "").split("/");
        const told = runs.filter((run) => (id ? run.id === id : String(run.day) === day));
        if (!told.length) {
            return nothing;
        }
        return html`<div class="look-tip" id="tip" role="tooltip">
            ${told.length === 1 ? this.oneRun(told[0]!, calendar) : this.daysRuns(told, calendar)}
        </div>`;
    }

    private oneRun(run: PlacedRun, calendar: Calendar): TemplateResult {
        const row = (name: string, value: string | undefined | null) =>
            value
                ? html`<tr>
                      <td>${this.text(name)}</td>
                      <td>${value}</td>
                  </tr>`
                : nothing;
        return html`<b>${this.when(run)}</b>
            <table>
                ${row("calendar.program", run.program)} ${row("calendar.length", this.duration(run.to - run.from))}
                ${row("card.energy", `${this.number(run.energy, 2)} kWh`)}
                ${row("card.cost", run.cost === null ? undefined : this.money(run.cost, calendar))}
                ${row("calendar.water", run.water === null ? undefined : this.litres(run.water))}
            </table>`;
    }

    private daysRuns(runs: PlacedRun[], calendar: Calendar): TemplateResult {
        const costs = known(runs, "cost");
        const amounts = [
            `${this.number(sum(runs.map((run) => run.energy)), 1)} kWh`,
            ...(costs.length ? [this.money(sum(costs), calendar)] : []),
        ].join(", ");
        const earlier = runs.length - LISTED;
        return html`<b>${this.dayLabel(runs[0]!.day, runs)}</b>
            <table class="list">
                ${runs.slice(-LISTED).map(
                    (run) =>
                        html`<tr>
                            <td>${this.times(run)}</td>
                            <td>${run.program ?? this.duration(run.to - run.from)}</td>
                            <td>${run.cost === null ? `${this.number(run.energy, 2)} kWh` : this.money(run.cost, calendar)}</td>
                        </tr>`,
                )}
            </table>
            ${earlier > 0 ? html`<div class="more">${this.text("calendar.earlier", { count: String(earlier) })}</div>` : nothing}
            <div class="more">${this.text("calendar.total", { amounts })}</div>`;
    }

    /** Over its mark, or under it when there is no room over it, and within the card's sides. */
    private placeTip(card: HTMLElement): void {
        const tip = card.querySelector<HTMLElement>(".look-tip");
        const mark = this.marks().find((each) => each.dataset.mark === this.tip?.mark);
        if (!tip || !mark) {
            return;
        }
        // Where it was for the mark before would limit its width.
        tip.style.left = "0";
        const [box, on] = [card.getBoundingClientRect(), mark.getBoundingClientRect()];
        const over = on.top - box.top - tip.offsetHeight - TIP.gap;
        const left = on.left - box.left + on.width / 2 - tip.offsetWidth / 2;
        tip.style.top = `${over >= TIP.edge ? over : on.bottom - box.top + TIP.gap}px`;
        tip.style.left = `${Math.max(TIP.edge, Math.min(left, card.clientWidth - tip.offsetWidth - TIP.edge))}px`;
    }

    private marks(): HTMLElement[] {
        return [...this.renderRoot.querySelectorAll<HTMLElement>(".mark")];
    }

    private markOf(event: Event): string | undefined {
        return (event.target as Element).closest<HTMLElement>(".mark")?.dataset.mark;
    }

    private readonly hover = (event: PointerEvent): void => {
        if (event.pointerType !== "touch" && !this.tip?.pinned) {
            this.point(this.markOf(event));
        }
    };

    private readonly focused = (event: FocusEvent): void => {
        if ((event.target as Element).matches(":focus-visible")) {
            this.point(this.markOf(event));
        }
    };

    private readonly leave = (): void => {
        if (!this.tip?.pinned) {
            this.tip = undefined;
        }
    };

    private point(mark: string | undefined): void {
        if (mark !== this.tip?.mark || this.tip?.pinned) {
            this.tip = mark ? { mark, pinned: false } : undefined;
        }
    }

    /** A press pins the popup of the mark it hits or lands next to, and another on the same mark closes it. */
    private readonly press = (event: MouseEvent): void => {
        let mark = this.markOf(event);
        if (!mark) {
            const marks = this.marks();
            const index = nearest(
                marks.map((each) => each.getBoundingClientRect()),
                event.clientX,
                event.clientY,
                PRESS_PX,
            );
            mark = index === undefined ? undefined : marks[index]!.dataset.mark;
        }
        this.tip = !mark || (this.tip?.pinned && this.tip.mark === mark) ? undefined : { mark, pinned: true };
    };

    /** The next mark takes the focus, which opens its popup. */
    private readonly arrows = (event: KeyboardEvent): void => {
        const marks = this.marks();
        const at = marks.findIndex((mark) => mark.dataset.mark === this.markOf(event));
        const last = marks.length - 1;
        const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last }[event.key];
        if (at >= 0 && next !== undefined) {
            event.preventDefault();
            marks[Math.min(Math.max(next, 0), last)]!.focus();
        }
    };

    /** A press anywhere else on the page. */
    private readonly pressed = (event: MouseEvent): void => {
        const plot = this.renderRoot.querySelector(".calendar");
        if (this.tip?.pinned && plot && !event.composedPath().includes(plot)) {
            this.tip = undefined;
        }
    };

    private readonly keyed = (event: KeyboardEvent): void => {
        if (event.key === "Escape") {
            this.tip = undefined;
        }
    };

    // ---- Texts ----

    /** A day of the calendar, which is the same whatever the time zone. */
    private on(day: number, options: Intl.DateTimeFormatOptions): string {
        return this.format(day * DAY, { timeZone: "UTC", ...options });
    }

    private dayText(day: number): string {
        return this.on(day, { weekday: "short", day: "numeric", month: "numeric" });
    }

    private dayLabel(day: number, runs: PlacedRun[]): string {
        const count =
            runs.length === 1 ? this.text("history.run_count_one") : this.text("history.run_count", { count: String(runs.length) });
        return `${this.dayText(day)}, ${count}`;
    }

    private times(run: PlacedRun): string {
        return `${this.clock(run.from)}–${this.clock(run.to)}`;
    }

    private when(run: PlacedRun): string {
        return this.text("history.when", { date: this.dayText(run.day), time: this.times(run) });
    }

    private periodText(from: number, to: number): string {
        if (this.period === "year") {
            return this.on(from, { year: "numeric" });
        }
        if (this.period === "week") {
            const date = (day: number) => this.on(day, { day: "numeric", month: "numeric" });
            return `${date(from)}–${date(to - 1)}`;
        }
        const year = (day: number) => new Date(day * DAY).getUTCFullYear();
        return this.on(from, { month: "long", ...(year(from) === year(this.today) ? {} : { year: "numeric" }) });
    }

    /** A cost with its unit, in hundredths while it is under one of the currency. */
    private money(value: number, { currency }: Calendar): string {
        const { factor, unit } = this.smallUnit(currency);
        if (factor > 1 && Math.abs(value) < 1) {
            return `${this.amount(value * factor, factor)} ${unit}`;
        }
        return new Intl.NumberFormat(this.language(), { style: "currency", currency }).format(value);
    }

    public static get styles(): CSSResultGroup {
        return calendarStyles;
    }
}

function days(from: number, to: number): number[] {
    return Array.from({ length: to - from }, (_, index) => from + index);
}

function percent(minutes: number): string {
    return `${((minutes / DAY_MINUTES) * 100).toFixed(2)}%`;
}

function sum(values: number[]): number {
    return values.reduce((total, value) => total + value, 0);
}

function known(runs: PlacedRun[], key: "cost" | "water"): number[] {
    return runs.flatMap((run) => run[key] ?? []);
}

function grouped(runs: PlacedRun[]): Map<number, PlacedRun[]> {
    const byDay = new Map<number, PlacedRun[]>();
    for (const run of runs) {
        byDay.set(run.day, [...(byDay.get(run.day) ?? []), run]);
    }
    return byDay;
}

if (!customElements.get("run-calendar-card")) {
    const registry = window as unknown as { customCards?: Record<string, unknown>[] };
    registry.customCards = registry.customCards ?? [];
    registry.customCards.push({
        type: "run-calendar-card",
        name: translate(browserLanguage(), "calendar.name"),
        description: translate(browserLanguage(), "calendar.description"),
        documentationURL: "https://github.com/jesmak/run_cycle_planner#run-calendar-card",
        preview: true,
    });
    customElements.define("run-calendar-card", RunCalendarCard);
}

declare global {
    interface HTMLElementTagNameMap {
        "run-calendar-card": RunCalendarCard;
    }
}
