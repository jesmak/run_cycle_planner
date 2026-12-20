/** A dashboard card for devices that run in cycles: when starting one is cheapest, how its run goes, and its past runs. */
import { LitElement, html, nothing } from "lit";
import type { CSSResultGroup, PropertyValues, TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { chart, smallCurve, track } from "./chart";
import { CARD_VERSION, DOMAIN } from "./const";
import "./editor";
import type { HomeAssistant } from "./hass";
import { validListRows } from "./list-size";
import { browserLanguage, translate } from "./localize/localize";
import { fitSegments, lineRest, markBar, measureLine, nothingToShow, placeDialog, problem, segments } from "./look";
import type { LineFit, LinePart } from "./look";
import {
    HOUR,
    MINUTE,
    SLOT,
    STEP,
    cheapestStart,
    clamp,
    curveCost,
    fitted,
    heldStart,
    knownUntil,
    planRange,
    priceColor,
    slotOf,
} from "./plan";
import type { PriceScale, RangePlan, Range } from "./plan";
import { SideScroll } from "./side-scroll";
import { cardStyles } from "./styles";
import { CHART_ROWS, LAYOUTS, SELECTORS, cardHeight, listHeight, selectorOf } from "./types";
import type { DeviceData, DeviceName, History, Program, Run, RunCycleCardConfig, RunUnderWay } from "./types";

/** How often the time moves on, and how often a device is read again besides when its entities change. */
const TICK_MS = 20_000;
const READ_MS = 5 * MINUTE;
/** Several entities change at once, and the device is read once for them. */
const GATHER_MS = 200;
/** A card narrower than this has 12 px of padding. */
const NARROW_PX = 400;
/** The menu's place in the card, and what it leaves of the card's height. */
const MENU = { side: 12, top: 66, rest: 78 };
/** The options of the line itself, which the whole card in its dialog doesn't get. */
const LINE_OPTIONS = ["layout", "grid_options", "layout_options"];
const DEFAULT_ICON = "mdi:progress-clock";
const DASH = "–";
/** What a hundredth of a currency is called. A currency that isn't here is shown whole. */
const HUNDREDTHS: Record<string, string> = { EUR: "", USD: "¢", GBP: "p", SEK: "öre", NOK: "øre", DKK: "øre" };
/** The entities whose change means that there is something new to read. */
const FOLLOWED = ["running", "program", "run_count", "cheapest_start", "cheapest_cost", "run_end"];

/** A device as it was read, with its prices as the card shows them. */
interface Device extends DeviceData {
    readAt: number;
    priceMap: Map<number, number>;
    rangeList: Range[];
    /** What turns the currency into what the card shows, and that one's name. */
    factor: number;
    unit: string;
}

/** What the card shows of a device that isn't running. */
interface Outlook extends RangePlan {
    program?: Program;
    known: number;
    cheapest?: number;
    start?: number;
    cost?: number;
    costNow?: number;
}

interface Drag {
    part: "start" | "from" | "to" | "window";
    x: number;
    /** Milliseconds in a pixel. */
    scale: number;
    range: Range;
    start: number;
    known: number;
    length: number;
    /** The range where the handles are now. */
    dragged?: Range;
    /** What a touch that turned out to be a scroll goes back to. */
    before?: number;
}

export class RunCycleCard extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config?: RunCycleCardConfig;
    @state() private names?: DeviceName[];
    @state() private devices = new Map<string, Device>();
    @state() private failed = false;
    @state() private now = Date.now();
    @state() private chosen?: string;
    /** Each device's range and start set by hand, on this screen only. */
    @state() private ranges = new Map<string, Range>();
    @state() private starts = new Map<string, number>();
    @state() private drag?: Drag;
    @state() private dialog?: "history" | "menu";
    @state() private history?: History;
    @state() private historyFailed = false;
    @state() private tab: "runs" | "programs" = "runs";
    /** The run or the program whose settings are open in the history, and what went wrong changing it. */
    @state() private edited?: string;
    /** The program whose removal waits for a second click. */
    @state() private removing?: string;
    @state() private wrong?: string;
    @state() private narrow = false;
    @state() private lineFit: LineFit = { rest: "words", label: true };
    /** The whole card in the line's dialog, while it is open. */
    private inner?: RunCycleCard;

    private timer?: number;
    private gathering?: number;
    private readonly toRead = new Set<string>();
    /** Counts each device's reads, so an answer that a later one has overtaken is dropped. */
    private readonly reads = new Map<string, number>();
    private historyReads = 0;
    private namesAt = 0;
    private observed?: Element;
    private readonly resizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => this.measure());

    public constructor() {
        super();
        new SideScroll(this, () => this.renderRoot?.querySelectorAll<HTMLElement>(".look-side-scroll") ?? []);
    }

    public static getConfigElement(): HTMLElement {
        return document.createElement("run-cycle-card-editor");
    }

    public static getStubConfig(): Record<string, unknown> {
        return {};
    }

    public setConfig(config: RunCycleCardConfig): void {
        const fail = (key: string, options = "") => new Error(translate(browserLanguage(), `common.${key}`).replace("{options}", options));
        if (!config) {
            throw fail("invalid_configuration");
        }
        const unset = (value: unknown) => value === undefined || value === null;
        const strange = [
            ...(unset(config.layout) || LAYOUTS.includes(config.layout!) ? [] : ["layout"]),
            ...(unset(config.selector) || SELECTORS.includes(config.selector!) ? [] : ["selector"]),
            ...(unset(config.chart_rows) || CHART_ROWS.includes(config.chart_rows!) ? [] : ["chart_rows"]),
            // The line has room for one device.
            ...(unset(config.devices) || (Array.isArray(config.devices) && (config.layout !== "line" || config.devices.length < 2))
                ? []
                : ["devices"]),
            ...(validListRows(config) ? [] : ["list_rows"]),
            ...(["price_low", "price_high"] as const).filter((key) => !unset(config[key]) && typeof config[key] !== "number"),
        ];
        if (strange.length) {
            throw fail("invalid_option", strange.join(", "));
        }
        // An option left empty in YAML is one left out.
        this.config = Object.fromEntries(Object.entries(config).filter(([, value]) => value !== null)) as RunCycleCardConfig;
    }

    // ---- The size ----

    /** In units of 50 px, for a masonry view. */
    public getCardSize(): number {
        return Math.ceil(this.height() / 50);
    }

    /**
     * The card asks for no rows, as it has its own height in whole ones, which fits the cell to it before the number of
     * devices is known too. The layout tab can't change it.
     */
    public getGridOptions(): Record<string, unknown> {
        const rows = (this.height() + 8) / 64;
        return { columns: 12, min_columns: 12, max_columns: 12, min_rows: rows, max_rows: rows };
    }

    private height(): number {
        const config = this.config ?? { type: "" };
        return cardHeight(config, this.names ? this.shown().length : (config.devices?.length ?? 1));
    }

    private isLine(): boolean {
        return this.config?.layout === "line";
    }

    // ---- The card's life ----

    public connectedCallback(): void {
        super.connectedCallback();
        this.timer = window.setInterval(() => this.tick(), TICK_MS);
        if (this.hasUpdated) {
            this.now = Date.now();
            void this.readNames();
            // Observed again once it has been drawn.
            this.requestUpdate();
        }
    }

    public disconnectedCallback(): void {
        super.disconnectedCallback();
        window.clearInterval(this.timer);
        window.clearTimeout(this.gathering);
        this.gathering = undefined;
        this.stopPlacing();
        // Off the page a dialog keeps its open attribute, and would come back open but no longer placed over the card.
        this.renderRoot.querySelector<HTMLDialogElement>("dialog[open]")?.close();
        this.dialog = undefined;
        this.drag = undefined;
        this.resizes?.disconnect();
        this.observed = undefined;
    }

    private tick(): void {
        const before = this.now;
        // A drag keeps its moment, or the range would move under the pointer.
        if (!this.drag) {
            this.now = Date.now();
        }
        // Without a device to show, the integration may still be starting.
        if (this.failed || !this.open() || this.now - this.namesAt >= READ_MS) {
            void this.readNames();
            return;
        }
        const quarter = slotOf(before) !== slotOf(this.now);
        const gone = [...this.starts.keys()].filter((id) => this.picked(id) === undefined);
        if (gone.length) {
            this.starts = new Map([...this.starts].filter(([id]) => !gone.includes(id)));
        }
        for (const device of this.devices.values()) {
            if (quarter || (device.run && this.now - device.readAt >= MINUTE)) {
                this.gather(device.entry_id);
            }
        }
    }

    /** Home Assistant hands over a new `hass` on every state change, most of which the card doesn't show. */
    protected shouldUpdate(changed: PropertyValues): boolean {
        // The whole card in a line's dialog gets each one, and tells by itself what it needs.
        if (this.inner && changed.has("hass")) {
            this.inner.hass = this.hass;
        }
        const before = changed.get("hass") as HomeAssistant | undefined;
        if (!before || !this.hass) {
            return true;
        }
        const differs = (id = "") => before.states[id] !== this.hass!.states[id];
        let drawn = false;
        // The power and the device's own entities are drawn only for the open device's run, and never on the line.
        const open = this.isLine() ? undefined : this.open()?.entry_id;
        for (const device of this.devices.values()) {
            if (FOLLOWED.some((key) => differs(device.entities[key]))) {
                this.gather(device.entry_id);
            }
            const told = device.run && device.entry_id === open ? [device.power, ...device.shown] : [];
            drawn ||= [...told, ...device.warnings].some(differs);
        }
        return drawn || changed.size > 1 || before.locale !== this.hass.locale || before.config !== this.hass.config;
    }

    protected willUpdate(changed: PropertyValues): void {
        if (changed.has("hass") && this.hass && !this.namesAt) {
            void this.readNames();
        } else if (changed.has("config") && this.names) {
            this.shown().forEach((device) => !this.devices.has(device.entry_id) && this.gather(device.entry_id));
        }
    }

    protected updated(): void {
        const card = this.renderRoot.querySelector("ha-card");
        if (card && this.isConnected && card !== this.observed) {
            this.resizes?.disconnect();
            this.resizes?.observe(card, { box: "border-box" });
            this.observed = card;
        }
        markBar(this, this.renderRoot.querySelector<HTMLElement>(".look-scroll"));
        this.measure();
    }

    private measure(): void {
        const card = this.renderRoot.querySelector<HTMLElement>("ha-card");
        if (card?.offsetWidth) {
            this.narrow = card.offsetWidth < NARROW_PX;
            fitSegments(this.renderRoot);
            const fit = this.isLine() ? measureLine(card, this.lineFit) : this.lineFit;
            if (fit.rest !== this.lineFit.rest) {
                this.lineFit = fit;
            }
        }
    }

    // ---- Reading ----

    private async readNames(): Promise<void> {
        if (!this.hass?.callWS || !this.isConnected) {
            return;
        }
        this.namesAt = Date.now();
        try {
            this.names = await this.hass.callWS<DeviceName[]>({ type: `${DOMAIN}/devices` });
            this.failed = false;
            await Promise.all(this.shown().map((device) => this.read(device.entry_id)));
        } catch {
            // What was read earlier stays in view over a passing failure, such as a restart.
            this.failed = true;
        }
    }

    private gather(id: string): void {
        this.toRead.add(id);
        this.gathering ??= window.setTimeout(() => {
            this.gathering = undefined;
            const ids = [...this.toRead];
            this.toRead.clear();
            void Promise.all(ids.map((each) => this.read(each)));
        }, GATHER_MS);
    }

    private async read(id: string): Promise<void> {
        const read = (this.reads.get(id) ?? 0) + 1;
        this.reads.set(id, read);
        try {
            const data = await this.hass!.callWS!<DeviceData>({ type: `${DOMAIN}/device`, entry_id: id });
            if (read !== this.reads.get(id)) {
                return;
            }
            const before = this.devices.get(id);
            const hundredth = HUNDREDTHS[data.currency];
            const factor = hundredth === undefined ? 1 : 100;
            this.devices = new Map(this.devices).set(id, {
                ...data,
                readAt: Date.now(),
                priceMap: new Map(data.prices.map(([slot, price]) => [Date.parse(slot), price * factor])),
                rangeList: data.ranges.map(([from, to]) => [Date.parse(from), Date.parse(to)]),
                factor,
                unit: hundredth === undefined ? data.currency : hundredth || this.text("unit.cent"),
            });
            if (this.dialog === "history" && id === this.open()?.entry_id && before?.runs !== data.runs) {
                void this.readHistory();
            }
        } catch {
            // It is read again with the list of devices at the next tick, which tells whether it is still there. Not at
            // every state change, while the failure lasts.
            this.namesAt = Date.now() - READ_MS;
        }
    }

    private async readHistory(): Promise<void> {
        const id = this.open()?.entry_id;
        const read = ++this.historyReads;
        try {
            const history = await this.hass!.callWS!<History>({ type: `${DOMAIN}/runs`, entry_id: id });
            if (read === this.historyReads && id === this.open()?.entry_id) {
                this.history = history;
            }
        } catch {
            this.historyFailed ||= read === this.historyReads;
        }
    }

    // ---- What there is to show ----

    private shown(): DeviceName[] {
        const wanted = this.config?.devices;
        const shown = (this.names ?? []).filter((device) => !wanted || wanted.includes(device.entry_id));
        return this.isLine() ? shown.slice(0, 1) : shown;
    }

    /** The device that is open, the first one until another is chosen. */
    private open(): DeviceName | undefined {
        const shown = this.shown();
        return shown.find((device) => device.entry_id === this.chosen) ?? shown[0];
    }

    private outlook(device: Device): Outlook {
        const { now } = this;
        const program = device.programs.find(({ id }) => id === device.program);
        const known = knownUntil(device.priceMap, now);
        const length = (program?.curve.length ?? 0) * MINUTE;
        const plan = planRange(length, now, known, device.rangeList, this.ranges.get(device.entry_id));
        if (!program) {
            // Without a program there is only the range to show.
            return { range: plan.range, known };
        }
        const cost = (start: number) => curveCost(program.curve, start, device.priceMap);
        const cheapest = plan.problem ? undefined : cheapestStart(program.curve, plan.range, device.priceMap);
        if (cheapest === undefined) {
            return { ...plan, problem: plan.problem ?? "prices", program, known };
        }
        const picked = this.picked(device.entry_id);
        const start = picked === undefined ? cheapest : heldStart(picked, length, plan.range);
        return { ...plan, program, known, cheapest, start, cost: cost(start), costNow: cost(now) };
    }

    /** The start picked by hand, until its quarter has passed. Then the cheapest start counts again. */
    private picked(id: string): number | undefined {
        const picked = this.starts.get(id);
        return picked !== undefined && picked + SLOT > this.now ? picked : undefined;
    }

    /** The run's program or the guess of it, which has a question mark, if it has runs to know its length from. */
    private programOf(device: Device, run: RunUnderWay): Program | undefined {
        const program = device.programs.find(({ id }) => id === (run.program ?? run.guessed));
        return program && !run.program ? { ...program, name: `${program.name}?` } : program;
    }

    /** When the run ends: as the device says, or after its program's usual length. */
    private endOf(device: Device, run: RunUnderWay): number | undefined {
        const program = this.programOf(device, run);
        return run.end ? Date.parse(run.end) : program && Date.parse(run.start) + program.curve.length * MINUTE;
    }

    private scaleOf(device: Device): PriceScale {
        const coming = [...device.priceMap].filter(([slot]) => slot + SLOT > this.now).map(([, price]) => price);
        return {
            low: this.config?.price_low,
            high: this.config?.price_high,
            least: coming.length ? Math.min(...coming) : 0,
            most: coming.length ? Math.max(...coming) : 0,
        };
    }

    // ---- Drawing ----

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass || !this.config) {
            return nothing;
        }
        const name = this.open();
        const line = this.isLine();
        // A line's dialog dims the page, as it covers the whole line.
        const kind = line ? "line" : this.narrow ? "look-dims narrow" : "look-dims";
        return html`<ha-card class=${kind} style="height: ${this.height()}px">
            ${
                name
                    ? line
                        ? this.line(name)
                        : this.whole(name)
                    : this.names || this.failed
                      ? html`${line ? nothing : this.ownHeader()} ${this.trouble(line)}`
                      : nothing
            }
            ${
                line
                    ? html`<dialog
                          class="look-dialog whole"
                          aria-label=${name?.name ?? nothing}
                          @close=${this.wholeClosed}
                          @click=${this.besideDialog}
                      ></dialog>`
                    : nothing
            }
        </ha-card>`;
    }

    /** Why there is no device to show. */
    private trouble(beside: boolean): TemplateResult {
        if (!this.names) {
            return problem("unavailable", this.text("common.unavailable"), { beside });
        }
        const ids = this.config?.devices ?? [];
        if (ids.length) {
            const text =
                ids.length === 1 ? this.text("common.missing_one") : this.text("common.missing_other", { count: String(ids.length) });
            return problem("missing", text, { ids, beside });
        }
        return problem("setup", this.text(this.names.length ? "common.none_shown" : "common.no_devices"), { beside });
    }

    /** The title the configuration itself has, empty for none, or undefined for the device's name. */
    private ownTitle(): string | undefined {
        const title = this.config?.title;
        return title === undefined ? undefined : String(title).trim();
    }

    /** The header over a problem, with only the title that the configuration itself has, and a dialog's button. */
    private ownHeader(): TemplateResult | typeof nothing {
        const own = this.ownTitle();
        return own || this.inDialog()
            ? html`<div class="look-header"><span class="look-title" title=${own || nothing}>${own}</span>${this.closeButton()}</div>`
            : nothing;
    }

    /** Whether this is the whole card in a line's dialog, which then has the dialog's close button in its header. */
    private inDialog(): boolean {
        return this.hasAttribute("in-dialog");
    }

    private closeButton(): TemplateResult | typeof nothing {
        return this.inDialog()
            ? this.iconButton("mdi:close", this.text("card.close"), () => this.closest("dialog")?.close(), "close")
            : nothing;
    }

    private whole(name: DeviceName): TemplateResult {
        const device = this.devices.get(name.entry_id);
        const shown = this.shown();
        const selector = selectorOf(this.config!, shown.length);
        const choices = shown.map((each) => ({ value: each.entry_id, name: each.name, icon: each.icon || DEFAULT_ICON }));
        return html`
            ${this.header(name, device, selector === "menu")}
            ${selector === "segments" ? segments(choices, name.entry_id, (id) => this.choose(id)) : nothing}
            ${device ? (device.run ? this.running(device, device.run) : this.resting(device)) : nothing}
            ${
                selector === "list"
                    ? html`<div class="others look-scroll" style="height: ${listHeight(this.config!, shown.length)}px">
                          ${shown.filter((each) => each !== name).map((each) => this.row(each))}
                      </div>`
                    : nothing
            }
            ${this.dialog === "menu" ? this.menu(shown, name) : nothing}
            ${this.dialog === "history" ? this.historyDialog(name, device) : nothing}
        `;
    }

    private disc(device: DeviceName): TemplateResult {
        return html`<span class="look-disc ${this.devices.get(device.entry_id)?.run ? "running" : ""}"
            ><ha-icon icon=${device.icon || DEFAULT_ICON}></ha-icon
        ></span>`;
    }

    private header(name: DeviceName, device: Device | undefined, menu: boolean): TemplateResult {
        const own = this.ownTitle();
        const title = own ?? name.name;
        const program =
            device && (device.run ? this.programOf(device, device.run) : device.programs.find(({ id }) => id === device.program));
        const energy = program && program.curve.reduce((sum, part) => sum + part, 0) / 1000;
        const about = program
            ? `${this.duration(program.curve.length * MINUTE)}, ${this.number(energy!, 1)} kWh`
            : (device?.run?.program_name ?? "");
        const sub = [own ? name.name : "", about].filter(Boolean).join(", ");
        const opens = html`<span class="opens"><ha-icon icon="mdi:chevron-down"></ha-icon></span>`;
        return html`<div class="head">
            ${
                menu
                    ? html`<button
                          type="button"
                          class="cover"
                          aria-haspopup="dialog"
                          aria-label="${this.text("card.choose_device")}, ${name.name}"
                          @click=${() => this.openDialog("menu")}
                      ></button>`
                    : nothing
            }
            <div class="look-header">
                ${this.disc(name)}
                <span class="look-title" title=${title}>${title}${menu && !own ? opens : nothing}</span>
                ${device?.warnings.map((id) => this.warning(id))}
                ${this.iconButton("mdi:history", this.text("card.runs_and_programs"), () => this.openHistory())} ${this.closeButton()}
            </div>
            <div class="look-sub" title=${sub}>${sub}${menu && own ? opens : nothing}</div>
        </div>`;
    }

    /** The icon of a warning that is on, which opens its entity. */
    private warning(entityId: string): TemplateResult | typeof nothing {
        const state = this.hass!.states[entityId];
        if (state?.state !== "on") {
            return nothing;
        }
        const name = this.hass!.formatEntityName?.(state, [{ type: "entity" }]) || String(state.attributes.friendly_name ?? entityId);
        const open = () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
        return html`<button type="button" class="icon-button warning" title=${name} aria-label=${name} @click=${open}>
            <ha-state-icon .hass=${this.hass} .stateObj=${state}></ha-state-icon>
        </button>`;
    }

    private iconButton(icon: string, label: string, act: () => void, kind = ""): TemplateResult {
        return html`<button type="button" class="icon-button ${kind}" title=${label} aria-label=${label} @click=${act}>
            <ha-icon icon=${icon}></ha-icon>
        </button>`;
    }

    private pills(device: Device): TemplateResult {
        return html`<div class="look-pills look-side-scroll">
            ${device.programs.map(
                (program) =>
                    html`<button
                        type="button"
                        class="look-pill ${program.id === device.program ? "on" : ""}"
                        aria-pressed=${program.id === device.program ? "true" : "false"}
                        @click=${() => this.chooseProgram(device, program)}
                    >
                        ${program.name}
                    </button>`,
            )}
        </div>`;
    }

    private banner(kind: string, icon: string, title: string, detail: unknown, aside: unknown = nothing): TemplateResult {
        return html`<div class="banner ${kind}">
            <ha-icon icon=${icon}></ha-icon>
            <div class="banner-text"><b title=${title}>${title}</b><small>${detail}</small></div>
            ${aside}
        </div>`;
    }

    private tile(name: string, value: string | undefined, unit: string): TemplateResult {
        return html`<div class="tile">
            <small title=${name}>${name}</small><b>${value ?? DASH}${value === undefined ? nothing : html` <i>${unit}</i>`}</b>
        </div>`;
    }

    private resting(device: Device): TemplateResult {
        const outlook = this.outlook(device);
        return html`${this.pills(device)}
            <div class="advice">${this.advice(device, outlook)}</div>
            ${this.plot(device, outlook.range, outlook)} ${this.slider(device, outlook)}`;
    }

    private advice(device: Device, outlook: Outlook): TemplateResult {
        const { program, start, cheapest, cost, costNow } = outlook;
        if (!program) {
            return html`${this.banner(
                    "",
                    "mdi:tag-outline",
                    this.text(device.runs_ignored ? "card.runs_ignored" : "card.no_programs"),
                    this.text(
                        device.runs_ignored ? "card.runs_ignored_detail" : device.runs ? "card.no_programs_detail" : "card.no_runs_detail",
                    ),
                )}
                <div class="tiles">
                    ${!device.runs ? this.emptyTiles() : nothing}
                    ${device.runs ? this.button(this.text("card.runs_and_programs"), this.text(device.runs_ignored ? "card.take_back" : "card.name_runs"), () => this.openHistory()) : nothing}
                </div>`;
        }
        if (start === undefined) {
            return this.issue(device, outlook);
        }
        const { now } = this;
        const soon = start - now < MINUTE;
        const best = start === cheapest;
        const detail = [
            this.text(best ? "card.cheapest" : "card.chosen"),
            ...(soon ? [] : [this.text("card.in", { duration: this.duration(start - now) })]),
            this.text("card.ready_at", { time: this.clock(start + program.curve.length * MINUTE) }),
        ]
            .map(together)
            .join(", ");
        const saved = cost === undefined || costNow === undefined ? undefined : costNow - cost;
        const amount = (value: number | undefined) => (value === undefined ? undefined : this.amount(value, device));
        return html`${this.banner(
                "",
                "mdi:clock-start",
                soon ? this.text("card.start_now") : this.text("card.start_at", { time: this.clock(start) }),
                detail,
                best
                    ? nothing
                    : this.iconButton("mdi:undo-variant", this.text("card.back"), () => {
                          this.starts = without(this.starts, device.entry_id);
                      }),
            )}
            <div class="tiles">
                ${this.tile(this.text("card.cost"), amount(cost), device.unit)}
                ${this.tile(this.text("card.cost_now"), amount(costNow), device.unit)}
                ${this.tile(this.text((saved ?? 0) < -1e-9 ? "card.extra" : "card.saving"), saved === undefined ? undefined : this.amount(Math.abs(saved), device), device.unit)}
            </div>`;
    }

    /** The tiles' place, when there is nothing to tell or to do. */
    private emptyTiles(): TemplateResult[] {
        return ["cost", "cost_now", "saving"].map((key) => this.tile(this.text(`card.${key}`), undefined, ""));
    }

    private button(name: string, value: string, act: () => void): TemplateResult {
        return html`<button type="button" class="tile" title="${name}, ${value}" @click=${act}>
            <small>${name}</small><b class=${value.length > 12 ? "long" : ""}>${value}</b>
        </button>`;
    }

    /** Why there is no start, with what the user can do about it. */
    private issue(device: Device, { problem: why, program, range, known, next, stretch, all }: Outlook): TemplateResult {
        const { now } = this;
        const set = (name: string, to: Range | undefined) =>
            to
                ? this.button(this.text(name), `${this.clock(to[0])}–${this.clock(to[1])}`, () => {
                      this.ranges = new Map(this.ranges).set(device.entry_id, to);
                      this.starts = without(this.starts, device.entry_id);
                  })
                : nothing;
        const [title, detail] = !device.priced
            ? [this.text("card.not_priced"), this.text("card.not_priced_detail")]
            : why === "short"
              ? [
                    this.text("card.short"),
                    this.text("card.short_detail", {
                        length: together(this.duration(program!.curve.length * MINUTE)),
                        range: together(this.duration(range[1] - range[0])),
                    }),
                ]
              : [
                    this.text("card.no_prices"),
                    known > now ? this.text("card.no_prices_detail", { time: this.clock(known) }) : this.text("card.no_prices_at_all"),
                ];
        const tomorrow = next !== undefined && this.date(next[0]) !== this.date(now);
        return html`${this.banner("issue", "mdi:alert-outline", title, detail)}
            <div class="tiles">
                ${set(tomorrow ? "card.move_tomorrow" : "card.move", next)} ${set("card.stretch", stretch)} ${set("card.use_known", all)}
                ${next || stretch || all ? nothing : this.emptyTiles()}
            </div>`;
    }

    private running(device: Device, run: RunUnderWay): TemplateResult {
        const { now } = this;
        const start = Date.parse(run.start);
        const program = this.programOf(device, run);
        const length = program && program.curve.length * MINUTE;
        const end = this.endOf(device, run);
        const passed = this.duration(Math.max(now - start, 0));
        const over = end !== undefined && end - now < MINUTE;
        const title = over
            ? this.text("card.ready_soon")
            : end === undefined
              ? this.text("card.running")
              : this.text("card.ready_about", { time: this.clock(end) });
        const detail = over
            ? length
                ? this.text("card.running_over", { passed, length: this.duration(length) })
                : this.text("card.running_for", { passed })
            : end === undefined
              ? this.text(run.program ? "card.running_first" : "card.running_for", { passed })
              : this.text("card.running_left", { passed, left: this.duration(end - now) });
        const told = device.shown.map((id) => this.stateOf(id)).filter((state) => state !== undefined);
        const power = this.powerOf(device);
        // Beside the title it would cut the time off on a narrow card.
        const shown = [...(this.narrow && power ? [power] : []), ...told, ...(run.water === null ? [] : [this.litres(run.water)])].join(
            ", ",
        );
        // What has been used is known, and the rest is as the program usually is, in the time that the device says is left.
        const minutes = Math.max(Math.floor((now - start) / MINUTE), 0);
        const usual = program?.curve.slice(minutes) ?? [];
        const ahead = run.end ? fitted(usual, Math.max(Math.round((end! - start) / MINUTE) - minutes, 0)) : usual;
        const rest = program && curveCost(ahead, start + minutes * MINUTE, device.priceMap);
        // The latest minutes may not have been read yet.
        const used = Array.from({ length: minutes }, (_, index) => run.curve[index] ?? run.curve[run.curve.length - 1] ?? 0);
        const curve = run.end ? [...used, ...ahead] : (program?.curve ?? run.curve);
        const cost = run.cost === null ? undefined : run.cost * device.factor;
        const whole = cost === undefined || rest === undefined ? undefined : cost + rest;
        const last = Math.max(end ?? now + HOUR, now + SLOT);
        const share = over ? 1 : end === undefined ? 0 : clamp((now - start) / (end - start), 0, 1);
        const name = run.program_name ?? program?.name;
        return html`${name ? html`<div class="look-pills"><button type="button" class="look-pill on" disabled title=${name}>${name}</button></div>` : nothing}
            <div class="advice ${name ? "" : "tall"}">
                ${this.banner(
                    "busy",
                    "mdi:progress-clock",
                    title,
                    shown ? html`<span>${detail}</span><span title=${shown}>${shown}</span>` : detail,
                    power && !this.narrow ? html`<span class="power">${power}</span>` : nothing,
                )}
                <div class="tiles">
                    ${this.tile(this.text("card.so_far"), cost === undefined ? undefined : this.amount(cost, device), device.unit)}
                    ${this.tile(this.text("card.whole_run"), whole === undefined ? undefined : this.amount(whole, device), device.unit)}
                    ${this.tile(this.text("card.energy"), this.number(run.energy, run.energy < 10 ? 2 : 1), "kWh")}
                </div>
            </div>
            ${this.plot(device, [start - SLOT, last + SLOT], { curve, start, now })}
            <div class="range progress">
                <div class="track"><div style="width: ${share * 100}%"></div></div>
                <span style="left: 0">${this.clock(start)}</span>
                ${end === undefined ? nothing : html`<span style="right: 0">${this.clock(end)}</span>`}
            </div>`;
    }

    private plot(
        device: Device,
        range: Range,
        shown: { program?: Program; curve?: number[]; start?: number; now?: number },
    ): TemplateResult {
        const { drag } = this;
        const scale = this.scaleOf(device);
        // With nothing known there is no range to draw, and the plot stays empty.
        const drawn: Range = range[1] - range[0] < SLOT ? [range[0], range[0] + 12 * HOUR] : range;
        const curve = shown.curve ?? shown.program?.curve;
        const { plot, axis } = chart({
            range: drawn,
            prices: device.priceMap,
            color: (price) => priceColor(price, scale),
            limits: [
                ...(scale.low === undefined ? [] : [{ price: scale.low, color: "var(--warning-color, #ffa600)" }]),
                ...(scale.high === undefined ? [] : [{ price: scale.high, color: "var(--error-color, #db4437)" }]),
            ],
            unit: device.unit,
            curve,
            start: shown.start,
            now: shown.now,
            dragged: drag?.dragged,
            narrow: this.narrow,
            number: (value, digits) => this.number(value, digits),
            clock: (at) => this.clock(at),
            hour: (at) => (this.twelve() ? this.format(at, { hour: "numeric", hourCycle: "h12" }) : String(this.minuteOfDay(at) / 60)),
            minuteOfDay: (at) => this.minuteOfDay(at),
            weekday: (at) => this.format(at, { weekday: "short" }),
        });
        const pickable = shown.now === undefined && shown.start !== undefined && curve !== undefined;
        return html`<div class="chart">
            ${
                pickable
                    ? html`<div
                          class="look-plot"
                          role="slider"
                          tabindex="0"
                          aria-label=${this.text("card.start")}
                          aria-valuemin=${range[0]}
                          aria-valuemax=${range[1] - curve.length * MINUTE}
                          aria-valuenow=${shown.start!}
                          aria-valuetext=${this.clock(shown.start!)}
                          @pointerdown=${(event: PointerEvent) => this.grab(event, "start", drawn)}
                          @pointermove=${this.move}
                          @pointerup=${this.drop}
                          @pointercancel=${this.cancel}
                          @keydown=${(event: KeyboardEvent) => this.key(event, (by) => this.setStart(shown.start! + by * STEP))}
                      >
                          ${plot}
                      </div>`
                    : html`<div class="look-plot">${plot}</div>`
            }
            ${axis}
        </div>`;
    }

    /** The range from now to the last known price: two handles, and the part between them, which moves the whole range. */
    private slider(device: Device, { range, known }: Outlook): TemplateResult {
        const { now } = this;
        if (known - now < SLOT) {
            return html`<div class="range"><div class="track"></div></div>`;
        }
        const [from, to] = this.drag?.dragged ?? range;
        const scale = this.scaleOf(device);
        const share = (at: number) => ((at - now) / (known - now)) * 100;
        const name = (at: number) => (at <= now ? this.text("card.now") : this.clock(at));
        const gradient = track([from, to], [now, known], device.priceMap, (price) => priceColor(price, scale));
        const thumb = (part: "from" | "to", at: number) =>
            html`<div
                class="thumb"
                data-part=${part}
                role="slider"
                tabindex="0"
                aria-label=${this.text(`card.range_${part}`)}
                aria-valuemin=${now}
                aria-valuemax=${known}
                aria-valuenow=${at}
                aria-valuetext=${name(at)}
                style="left: ${share(at)}%"
                @keydown=${(event: KeyboardEvent) =>
                    this.key(event, (by) => this.setRange(this.moved(part, range, by * SLOT, known, this.length(device))))}
            ></div>`;
        // Near an end a label keeps to the handle's outer edge.
        const label = (at: number, text: string) =>
            html`<span class=${at < 8 ? "first" : at > 92 ? "last" : ""} style=${at < 8 || at > 92 ? "" : `left: ${at}%`}>${text}</span>`;
        return html`<div
            class="range"
            @pointerdown=${(event: PointerEvent) => this.grab(event, "window", [now, known])}
            @pointermove=${this.move}
            @pointerup=${this.drop}
            @pointercancel=${this.cancel}
        >
            <div class="track" style="background-image: ${gradient}"></div>
            <div class="window" data-part="window" style="left: ${share(from)}%; width: ${share(to) - share(from)}%"></div>
            ${thumb("from", from)} ${thumb("to", to)}
            ${
                share(to) - share(from) < 20
                    ? label((share(from) + share(to)) / 2, `${name(from)}–${this.clock(to)}`)
                    : html`${label(share(from), name(from))} ${label(share(to), this.clock(to))}`
            }
        </div>`;
    }

    // ---- Dragging the start and the range ----

    private length(device: Device): number {
        return (device.programs.find(({ id }) => id === device.program)?.curve.length ?? 0) * MINUTE;
    }

    private opened(): Device | undefined {
        return this.devices.get(this.open()?.entry_id ?? "");
    }

    private setStart(start: number): void {
        const device = this.opened();
        if (device) {
            const held = heldStart(start, this.length(device), this.outlook(device).range);
            // A move within the same five minutes draws nothing new.
            if (this.starts.get(device.entry_id) !== held) {
                this.starts = new Map(this.starts).set(device.entry_id, held);
            }
        }
    }

    private setRange(range: Range): void {
        const device = this.opened();
        if (device) {
            this.ranges = new Map(this.ranges).set(device.entry_id, range);
            this.starts = without(this.starts, device.entry_id);
        }
    }

    /** The range with a handle, or all of it, moved that far, in quarters and never shorter than the program. */
    private moved(part: Drag["part"], [from, to]: Range, by: number, known: number, length: number): Range {
        const { now } = this;
        const quarter = (at: number) => Math.round(at / SLOT) * SLOT;
        const least = Math.max(length, SLOT);
        if (part === "from") {
            return [clamp(quarter(from + by), now, Math.max(now, to - least)), to];
        }
        if (part === "to") {
            return [from, clamp(quarter(to + by), Math.min(known, from + least), known)];
        }
        const shift = clamp(quarter(from + by) - from, now - from, known - to);
        return [from + shift, to + shift];
    }

    private grab(event: PointerEvent, part: Drag["part"], [first, last]: Range): void {
        const device = this.opened();
        if (!device || event.button !== 0) {
            return;
        }
        const element = event.currentTarget as HTMLElement;
        const box = element.getBoundingClientRect();
        const scale = (last - first) / box.width;
        const at = first + (event.clientX - box.left) * scale;
        const outlook = this.outlook(device);
        const { range, known } = outlook;
        const length = this.length(device);
        const grabbed = (event.target as HTMLElement).dataset.part as Drag["part"] | undefined;
        // Beside the handles the nearer one is taken.
        const taken = part === "start" ? part : (grabbed ?? (Math.abs(at - range[0]) < Math.abs(at - range[1]) ? "from" : "to"));
        const current = outlook.start ?? range[0];
        // Beside the curve it moves under the pointer.
        const start = at >= current && at <= current + length ? current : at - length / 2;
        element.setPointerCapture(event.pointerId);
        this.drag = { part: taken, x: event.clientX, scale, range, start, known, length, before: this.starts.get(device.entry_id) };
        if (taken === "start") {
            if (start !== current) {
                this.setStart(start);
            }
        } else {
            this.drag.dragged = range;
        }
    }

    private readonly move = (event: PointerEvent): void => {
        const { drag } = this;
        if (!drag) {
            return;
        }
        const by = (event.clientX - drag.x) * drag.scale;
        if (drag.part !== "start") {
            const dragged = this.moved(drag.part, drag.range, by, drag.known, drag.length);
            // A move within the same quarter draws nothing new.
            if (dragged[0] !== drag.dragged?.[0] || dragged[1] !== drag.dragged?.[1]) {
                this.drag = { ...drag, dragged };
            }
        } else if (by) {
            this.setStart(drag.start + by);
        }
    };

    private readonly drop = (): void => {
        const { drag } = this;
        this.drag = undefined;
        if (drag?.dragged && (drag.dragged[0] !== drag.range[0] || drag.dragged[1] !== drag.range[1])) {
            this.setRange(drag.dragged);
        }
    };

    /** A touch that scrolls the page instead changes nothing. */
    private readonly cancel = (): void => {
        const { drag } = this;
        this.drag = undefined;
        const id = this.open()?.entry_id;
        if (drag?.part === "start" && id) {
            this.starts = drag.before === undefined ? without(this.starts, id) : new Map(this.starts).set(id, drag.before);
        }
    };

    private key(event: KeyboardEvent, act: (by: number) => void): void {
        const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 }[event.key];
        if (by) {
            event.preventDefault();
            act(by);
        }
    }

    // ---- The devices ----

    private row(name: DeviceName, current?: boolean): TemplateResult {
        const device = this.devices.get(name.entry_id);
        const { sub, curve, main, warns, small } = device
            ? this.rowTexts(device)
            : { sub: "", curve: [], main: "", warns: false, small: "" };
        return html`<div class="item">
            <button type="button" class="row ${current ? "current" : ""}" @click=${() => this.choose(name.entry_id)}>
                ${this.disc(name)}
                <span class="row-text"><b title=${name.name}>${name.name}</b><small title=${sub}>${sub}</small></span>
                ${smallCurve(curve)}
                <span class="row-end"><b class=${warns ? "warns" : ""}>${main}</b><small>${small}</small></span>
            </button>
        </div>`;
    }

    private rowTexts(device: Device): { sub: string; curve: number[]; main: string; warns: boolean; small: string } {
        const { now } = this;
        const said = (program: Program) => `${program.name}, ${this.duration(program.curve.length * MINUTE)}`;
        if (device.run) {
            const program = this.programOf(device, device.run);
            const end = this.endOf(device, device.run);
            const small = !end
                ? ""
                : end - now < MINUTE
                  ? this.text("row.ready_soon")
                  : this.text("row.ready_at", { time: this.clock(end) });
            const sub = program ? said(program) : (device.run.program_name ?? "");
            return { sub, curve: program?.curve ?? device.run.curve, main: this.text("row.running"), warns: false, small };
        }
        const { program, start, cost, costNow, problem: why } = this.outlook(device);
        if (!program) {
            return {
                sub: this.text(device.runs_ignored ? "row.runs_ignored" : "row.no_programs"),
                curve: [],
                main: "",
                warns: false,
                small: "",
            };
        }
        const common = { sub: said(program), curve: program.curve };
        if (start === undefined) {
            return device.priced
                ? { ...common, main: this.text("row.choose_time"), warns: true, small: this.text(`row.${why ?? "prices"}`) }
                : { ...common, main: "", warns: false, small: this.text("row.prices") };
        }
        const amount = (value?: number) => (value === undefined ? DASH : this.amount(value, device));
        return {
            ...common,
            main: start - now < MINUTE ? this.text("row.now") : this.text("row.at", { time: this.clock(start) }),
            warns: false,
            small: this.text("row.costs", { cost: amount(cost), unit: device.unit, now: amount(costNow) }),
        };
    }

    // ---- The line and its dialog ----

    /** One device in one row, which opens the whole card in a dialog. */
    private line(name: DeviceName): TemplateResult {
        const device = this.devices.get(name.entry_id);
        const { parts, state, color } = device ? this.lineTexts(device) : { parts: [], state: "", color: undefined };
        const own = this.ownTitle();
        const label = [own, name.name, parts.map(({ long }) => long).join(", ")].filter(Boolean).join(", ");
        return html`<div
            class="look-line look-line-inset look-fit-${this.lineFit.rest} ${state}"
            style=${color ? `--run-cost: ${color}` : nothing}
            role="button"
            tabindex="0"
            aria-haspopup="dialog"
            aria-label=${label}
            title=${label}
            @click=${this.openWhole}
            @keydown=${(event: KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    this.openWhole();
                }
            }}
        >
            <span class="look-disc"><ha-icon icon=${name.icon || DEFAULT_ICON}></ha-icon></span>
            <span class="look-line-main">${own || name.name}</span>
            ${lineRest(parts, this.lineFit)}
        </div>`;
    }

    /** What a line says after its name, its state as a class, and its cost's colour by the price of an average kilowatt-hour. */
    private lineTexts(device: Device): { parts: LinePart[]; state: string; color?: string } {
        const { now } = this;
        const warning = (long: string) => ({ parts: [{ long, icon: "mdi:alert-outline", tone: "warns" }], state: "issue" });
        if (device.run) {
            const end = this.endOf(device, device.run);
            const icon = "mdi:progress-clock";
            const part = !end
                ? { long: this.text("row.running"), icon }
                : end - now < MINUTE
                  ? { long: this.text("row.ready_soon"), icon }
                  : { long: this.text("row.ready_at", { time: this.clock(end) }), short: this.clock(end), icon };
            return { parts: [part], state: "running" };
        }
        const { program, start, cost, problem: why } = this.outlook(device);
        if (!program) {
            return device.runs
                ? warning(this.text(device.runs_ignored ? "row.runs_ignored" : "row.name_runs"))
                : { parts: [{ long: this.text("row.no_programs") }], state: "" };
        }
        if (start === undefined) {
            return device.priced ? warning(this.text(`row.${why ?? "prices"}`)) : { parts: [{ long: this.text("row.prices") }], state: "" };
        }
        const soon = start - now < MINUTE;
        const time = this.clock(start);
        const when = soon
            ? { long: this.text("row.start_now"), short: this.text("row.now") }
            : { long: this.text("row.at", { time }), short: time };
        const parts: LinePart[] = [{ ...when, icon: "mdi:clock-start" }];
        if (cost !== undefined) {
            parts.push({ long: `${this.amount(cost, device)} ${device.unit}`, tone: "cost" });
        }
        const energy = program.curve.reduce((sum, part) => sum + part, 0) / 1000;
        const color = cost === undefined || !energy ? undefined : priceColor(cost / energy, this.scaleOf(device));
        return { parts, state: soon ? "best" : "waits", color };
    }

    private readonly openWhole = (): void => {
        const dialog = this.renderRoot.querySelector<HTMLDialogElement>(".look-dialog");
        const name = this.open();
        if (!dialog || dialog.open || !name) {
            return;
        }
        const inner = document.createElement("run-cycle-card");
        const config = Object.fromEntries(Object.entries(this.config!).filter(([key]) => !LINE_OPTIONS.includes(key)));
        inner.setConfig({ ...config, devices: [name.entry_id] } as RunCycleCardConfig);
        // What is read already, so the dialog opens with it.
        inner.names = this.names;
        inner.devices = this.devices;
        inner.hass = this.hass;
        inner.toggleAttribute("in-dialog", true);
        this.inner = inner;
        dialog.replaceChildren(inner);
        this.show(dialog);
        void inner.updateComplete.then(this.place);
    };

    private readonly wholeClosed = (): void => {
        this.stopPlacing();
        this.inner = undefined;
        this.renderRoot.querySelector(".whole")?.replaceChildren();
        this.renderRoot.querySelector<HTMLElement>(".look-line")?.focus();
    };

    private choose(id: string): void {
        this.chosen = id;
        this.drag = undefined;
        this.closeDialog();
    }

    private chooseProgram(device: Device, program: Program): void {
        // Shown at once, and read again when the entity changes.
        this.devices = new Map(this.devices).set(device.entry_id, { ...device, program: program.id });
        this.starts = without(this.starts, device.entry_id);
        const select = device.entities.program;
        if (select) {
            this.hass!.callService?.("select", "select_option", { option: program.name }, { entity_id: select }).then(
                () => this.gather(device.entry_id),
                () => this.gather(device.entry_id),
            );
        }
    }

    // ---- The dialogs ----

    private menu(shown: DeviceName[], open: DeviceName): TemplateResult {
        return this.dialogOf(
            "menu",
            this.text("card.choose_device"),
            html`<div class="look-scroll">${shown.map((each) => this.row(each, each === open))}</div>`,
        );
    }

    private dialogOf(kind: string, label: string, content: TemplateResult): TemplateResult {
        return html`<dialog class="look-dialog ${kind}" aria-label=${label} @close=${this.dialogClosed} @click=${this.besideDialog}>
            ${content}
        </dialog>`;
    }

    private async openDialog(which: "history" | "menu"): Promise<void> {
        this.dialog = which;
        await this.updateComplete;
        const dialog = this.renderRoot.querySelector<HTMLDialogElement>(".look-dialog");
        if (!dialog || dialog.open) {
            return;
        }
        this.show(dialog);
        // Closed, it had no scrollbar to measure.
        markBar(this, dialog.querySelector<HTMLElement>(".look-scroll"));
    }

    /** Opens a dialog and keeps it in its place. */
    private show(dialog: HTMLDialogElement): void {
        dialog.showModal();
        this.place();
        this.placing.observe(dialog);
        window.addEventListener("resize", this.place);
        window.addEventListener("scroll", this.place, true);
    }

    /** The history is over the whole card, and the menu under the header inside it. */
    private readonly place = (): void => {
        const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog[open]");
        const card = this.renderRoot.querySelector<HTMLElement>("ha-card");
        if (!dialog || !card) {
            return;
        }
        if (!dialog.classList.contains("menu")) {
            placeDialog(dialog, card);
            return;
        }
        const box = card.getBoundingClientRect();
        const side = MENU.side - (this.narrow ? 4 : 0);
        dialog.style.left = `${box.left + side}px`;
        dialog.style.top = `${box.top + MENU.top - (this.narrow ? 4 : 0)}px`;
        dialog.style.width = `${box.width - 2 * side}px`;
        dialog.style.maxHeight = `${box.height - MENU.rest}px`;
    };

    private readonly placing = new ResizeObserver(this.place);

    private stopPlacing(): void {
        this.placing.disconnect();
        window.removeEventListener("resize", this.place);
        window.removeEventListener("scroll", this.place, true);
    }

    private readonly closeDialog = (): void => {
        this.renderRoot.querySelector<HTMLDialogElement>("dialog[open]")?.close();
    };

    private readonly dialogClosed = (): void => {
        this.stopPlacing();
        this.dialog = undefined;
        this.edited = undefined;
        this.removing = undefined;
        this.wrong = undefined;
    };

    /** A tap on the backdrop closes the dialog. One on its padding has the same target, but is inside its box. */
    private readonly besideDialog = (event: MouseEvent): void => {
        const dialog = event.currentTarget as HTMLDialogElement;
        const box = dialog.getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (event.target === dialog && outside) {
            dialog.close();
        }
    };

    // ---- The history ----

    private openHistory(): void {
        this.history = undefined;
        this.historyFailed = false;
        this.tab = "runs";
        void this.readHistory();
        void this.openDialog("history");
    }

    private historyDialog(name: DeviceName, device?: Device): TemplateResult {
        const { history, tab } = this;
        const tabs = (["runs", "programs"] as const).map(
            (each) =>
                html`<button
                    type="button"
                    role="tab"
                    class=${each === tab ? "on" : ""}
                    aria-selected=${each === tab ? "true" : "false"}
                    @click=${() => {
                        this.tab = each;
                        this.edit(undefined);
                    }}
                >
                    ${this.text(`history.${each}`)}
                </button>`,
        );
        const items =
            history && (tab === "runs" ? history.runs.map((run) => this.pastRun(run, history, device)) : this.programRows(history, device));
        return this.dialogOf(
            "history",
            this.text("card.runs_and_programs"),
            html`<div class="look-header">
                    <span class="look-title">${name.name}</span
                    >${this.iconButton("mdi:close", this.text("card.close"), this.closeDialog, "close")}
                </div>
                <div class="tabs" role="tablist">${tabs}</div>
                ${
                    !history && this.historyFailed
                        ? problem("unavailable", this.text("history.unavailable"))
                        : html`<div class="look-scroll">
                              ${items?.length ? items : history ? nothingToShow("mdi:history", this.text(`history.no_${tab}`)) : nothing}
                          </div>`
                }`,
        );
    }

    private edit(id: string | undefined): void {
        this.edited = this.edited === id ? undefined : id;
        this.removing = undefined;
        this.wrong = undefined;
    }

    private error(): TemplateResult | typeof nothing {
        return this.wrong ? html`<div class="wrong" role="alert">${this.text(`history.${this.wrong}`)}</div>` : nothing;
    }

    private pastRun(run: Run, history: History, device?: Device): TemplateResult {
        const open = this.edited === run.id;
        const start = Date.parse(run.start);
        const program = history.programs.find(({ id }) => id === run.program);
        const when = this.text("history.when", {
            date: this.format(start, { weekday: "short", day: "numeric", month: "numeric" }),
            time: this.clock(start),
        });
        const about = [when, this.duration(Date.parse(run.end) - start), ...(run.ignored ? [this.text("history.ignored")] : [])].join(", ");
        const cost = run.cost === null || !device ? "" : `${this.amount(run.cost * device.factor, device)} ${device.unit}`;
        const energy = `${this.number(run.energy, 2)} kWh`;
        const change = (changes: Record<string, unknown>) => this.change("change_run", { run_id: run.id, ...changes });
        return html`<div class="item ${run.ignored ? "ignored" : ""}">
            <button type="button" class="row" aria-expanded=${open ? "true" : "false"} @click=${() => this.edit(run.id)}>
                <span class="row-text"
                    ><b class=${program || run.ignored ? "" : "warns"}>${program?.name ?? this.text("history.name_run")}</b
                    ><small title=${about}>${about}</small></span
                >
                ${smallCurve(run.curve)}
                <span class="row-end"
                    ><b>${cost || energy}</b
                    ><small>${[...(cost ? [energy] : []), ...(run.water === null ? [] : [this.litres(run.water)])].join(", ")}</small></span
                >
            </button>
            ${
                open
                    ? html`<div class="edit">
                          ${
                              history.programs.length
                                  ? html`<div class="look-pills">
                                        ${history.programs.map(
                                            ({ id, name }) =>
                                                html`<button
                                                    type="button"
                                                    class="look-pill ${id === run.program ? "on" : ""}"
                                                    aria-pressed=${id === run.program ? "true" : "false"}
                                                    @click=${() => change({ program: id === run.program ? null : id })}
                                                >
                                                    ${name}
                                                </button>`,
                                        )}
                                    </div>`
                                  : nothing
                          }
                          ${this.nameForm("", this.text("history.new_program"), (name) => change({ new_program: name }))} ${this.error()}
                          <div class="actions">
                              ${this.action(
                                  run.ignored ? "mdi:undo" : "mdi:cancel",
                                  this.text(run.ignored ? "history.take_back" : "history.ignore"),
                                  () => change({ ignored: !run.ignored }),
                                  { hint: this.text("history.ignore_hint") },
                              )}
                              ${this.removing === run.id ? nothing : this.askRemoval(run.id, this.text("history.remove_run"))}
                          </div>
                          ${
                              this.removing === run.id
                                  ? this.removal(this.text("history.remove_run"), this.removeRunHint(run, history), () =>
                                        this.change("remove_run", { run_id: run.id }),
                                    )
                                  : nothing
                          }
                      </div>`
                    : nothing
            }
        </div>`;
    }

    private programRows(history: History, device?: Device): TemplateResult[] {
        return history.programs.map(({ id, name, runs, ignored }) => {
            const open = this.edited === id;
            const curve = device?.programs.find((program) => program.id === id)?.curve ?? [];
            const count = runs === 1 ? this.text("history.run_count_one") : this.text("history.run_count", { count: String(runs) });
            const about = [...(curve.length ? [this.duration(curve.length * MINUTE)] : []), count].join(", ");
            const energy = curve.length ? `${this.number(curve.reduce((sum, part) => sum + part, 0) / 1000, 2)} kWh` : "";
            return html`<div class="item">
                <button type="button" class="row" aria-expanded=${open ? "true" : "false"} @click=${() => this.edit(id)}>
                    <span class="row-text"><b title=${name}>${name}</b><small>${about}</small></span>
                    ${smallCurve(curve)}
                    <span class="row-end"><b>${energy}</b></span>
                </button>
                ${
                    open
                        ? html`<div class="edit">
                              ${this.nameForm(name, this.text("history.program_name"), (to) => this.change("rename_program", { program_id: id, name: to }))}
                              ${this.error()}
                              ${
                                  this.removing === id
                                      ? this.removal(this.text("history.remove"), this.removeProgramHint(runs + ignored), () =>
                                            this.change("remove_program", { program_id: id }),
                                        )
                                      : html`<div class="actions">${this.askRemoval(id, this.text("history.remove"))}</div>`
                              }
                          </div>`
                        : nothing
                }
            </div>`;
        });
    }

    private removeProgramHint(runs: number): string {
        return runs === 1 ? this.text("history.remove_hint_one") : this.text("history.remove_hint", { count: String(runs) });
    }

    private removeRunHint(run: Run, history: History): string {
        const program = history.programs.find(({ id }) => id === run.program);
        const last = program && program.runs + program.ignored === 1;
        return this.text(last ? "history.remove_run_hint_last" : "history.remove_run_hint");
    }

    private askRemoval(id: string, label: string): TemplateResult {
        return this.action("mdi:delete-outline", label, () => {
            this.removing = id;
        });
    }

    /** Removing takes two clicks, as it can't be undone. Cancel is first, where a double click lands. */
    private removal(label: string, hint: string, remove: () => void): TemplateResult {
        const cancel = () => {
            this.removing = undefined;
        };
        return html`<div class="hint" role="status">${hint}</div>
            <div class="actions">
                ${this.action("mdi:close", this.text("history.cancel"), cancel)}
                ${this.action("mdi:delete-outline", label, remove, { removes: true })}
            </div>`;
    }

    private action(icon: string, label: string, act: () => void, { hint = "", removes = false } = {}): TemplateResult {
        return html`<button type="button" class="action ${removes ? "removes" : ""}" title=${hint || nothing} @click=${act}>
            <ha-icon icon=${icon}></ha-icon>${label}
        </button>`;
    }

    private nameForm(value: string, label: string, save: (name: string) => void): TemplateResult {
        return html`<form
            @submit=${(event: SubmitEvent) => {
                event.preventDefault();
                const name = (event.currentTarget as HTMLFormElement).querySelector("input")!.value.trim();
                if (name) {
                    save(name);
                }
            }}
        >
            <input type="text" maxlength="60" .value=${value} placeholder=${label} aria-label=${label} />
            <button type="submit" class="save">${this.text("history.save")}</button>
        </form>`;
    }

    private async change(command: string, data: Record<string, unknown>): Promise<void> {
        const id = this.open()?.entry_id;
        this.wrong = undefined;
        try {
            await this.hass!.callWS!({ type: `${DOMAIN}/${command}`, entry_id: id, ...data });
            this.edit(undefined);
            await Promise.all([this.readHistory(), id ? this.read(id) : undefined]);
        } catch (error) {
            this.wrong = (error as { code?: string })?.code === "name_in_use" ? "name_in_use" : "failed";
        }
    }

    // ---- Texts ----

    private readonly formats = new Map<string, Intl.DateTimeFormat>();
    private readonly numbers = new Map<string, Intl.NumberFormat>();
    private readonly clocks = new Map<string | undefined, boolean>();

    /** Formatters are kept, as making one is slow and a chart needs many times each time it is drawn. */
    private format(at: number, options: Intl.DateTimeFormatOptions, language = this.language()): string {
        const key = JSON.stringify([language, this.hass?.config?.time_zone, options]);
        let format = this.formats.get(key);
        if (!format) {
            format = new Intl.DateTimeFormat(language, { timeZone: this.hass?.config?.time_zone, ...options });
            this.formats.set(key, format);
        }
        return format.format(at);
    }

    private clock(at: number): string {
        return this.format(at, { hour: "numeric", minute: "2-digit", hourCycle: this.twelve() ? "h12" : "h23" });
    }

    /** Whether the clock has 12 hours: the user's choice, or the language's or the system's own. */
    private twelve(): boolean {
        const chosen = this.hass?.locale?.time_format;
        const language = chosen === "system" ? undefined : this.language();
        if (chosen === "12" || chosen === "24") {
            return chosen === "12";
        }
        let twelve = this.clocks.get(language);
        if (twelve === undefined) {
            twelve = !!new Intl.DateTimeFormat(language, { hour: "numeric" }).resolvedOptions().hour12;
            this.clocks.set(language, twelve);
        }
        return twelve;
    }

    private date(at: number): string {
        return this.format(at, { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA");
    }

    private minuteOfDay(at: number): number {
        const [hours, minutes] = this.format(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-GB").split(":").map(Number);
        return hours! * 60 + minutes!;
    }

    private duration(length: number): string {
        const total = Math.max(Math.round(length / MINUTE), 0);
        const [hours, minutes] = [Math.floor(total / 60), total % 60];
        return [
            ...(hours ? [`${hours} ${this.text("unit.hour")}`] : []),
            ...(minutes || !hours ? [`${minutes} ${this.text("unit.minute")}`] : []),
        ].join(" ");
    }

    private number(value: number, digits: number): string {
        const key = `${this.language()} ${digits}`;
        let format = this.numbers.get(key);
        if (!format) {
            format = new Intl.NumberFormat(this.language(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
            this.numbers.set(key, format);
        }
        return format.format(value);
    }

    /** An entity's state as Home Assistant shows it, when it has one. */
    private stateOf(id: string): string | undefined {
        const entity = this.hass!.states[id];
        return !entity || ["unknown", "unavailable"].includes(entity.state)
            ? undefined
            : (this.hass!.formatEntityState?.(entity) ?? entity.state);
    }

    /** The power as it is now, without a watt's decimals. */
    private powerOf(device: Device): string | undefined {
        const shown = this.stateOf(device.power);
        const { state, attributes } = this.hass!.states[device.power] ?? { state: "", attributes: {} as Record<string, unknown> };
        return shown !== undefined && attributes.unit_of_measurement === "W" ? `${this.number(Number(state), 0)} W` : shown;
    }

    private litres(value: number): string {
        return `${this.number(value, 0)} ${this.text("unit.litre")}`;
    }

    /** A cost without its unit, in hundredths to the nearest one unless it is small, and in whole currency to two decimals. */
    private amount(value: number, device: Device): string {
        return this.number(value, device.factor === 1 ? 2 : Math.abs(value) < 9.95 ? 1 : 0);
    }

    private language(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }

    private text(key: string, values: Record<string, string> = {}): string {
        return Object.entries(values).reduce(
            (text, [name, value]) => text.replace(`{${name}}`, () => value),
            translate(this.language(), key),
        );
    }

    public static get styles(): CSSResultGroup {
        return cardStyles;
    }
}

/** The text kept on one line. */
function together(text: string): string {
    return text.replaceAll(" ", "\u00a0");
}

function without<T>(map: ReadonlyMap<string, T>, key: string): Map<string, T> {
    const rest = new Map(map);
    rest.delete(key);
    return rest;
}

if (!customElements.get("run-cycle-card")) {
    const registry = window as unknown as { customCards?: Record<string, unknown>[] };
    registry.customCards = registry.customCards ?? [];
    registry.customCards.push({
        type: "run-cycle-card",
        name: translate(browserLanguage(), "common.name"),
        description: translate(browserLanguage(), "common.description"),
        documentationURL: "https://github.com/jesmak/run_cycle_planner#run-cycle-card",
        preview: true,
    });
    customElements.define("run-cycle-card", RunCycleCard);
    console.info(
        `%c  RUN-CYCLE-CARD \n%c  ${CARD_VERSION}    `,
        "color: lightblue; font-weight: bold; background: black",
        "color: white; font-weight: bold; background: dimgray",
    );
}

declare global {
    interface HTMLElementTagNameMap {
        "run-cycle-card": RunCycleCard;
    }
}
