/** What the integration's cards share: Home Assistant itself, and the texts and numbers in the viewer's language. */
import { LitElement, html } from "lit";
import type { TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { problem } from "./look";
import { MINUTE } from "./plan";
import type { DeviceName } from "./types";

/** What a hundredth of a currency is called. A currency that isn't here is shown whole. */
const HUNDREDTHS: Record<string, string> = { EUR: "", USD: "¢", GBP: "p", SEK: "öre", NOK: "øre", DKK: "øre" };

export class PlannerCard extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;

    private readonly formats = new Map<string, Intl.DateTimeFormat>();
    private readonly numbers = new Map<string, Intl.NumberFormat>();
    private readonly clocks = new Map<string | undefined, boolean>();

    /** Formatters are kept, as making one is slow and a chart needs many times each time it is drawn. */
    protected format(at: number, options: Intl.DateTimeFormatOptions, language = this.language()): string {
        const key = JSON.stringify([language, this.hass?.config?.time_zone, options]);
        let format = this.formats.get(key);
        if (!format) {
            format = new Intl.DateTimeFormat(language, { timeZone: this.hass?.config?.time_zone, ...options });
            this.formats.set(key, format);
        }
        return format.format(at);
    }

    protected clock(at: number): string {
        return this.format(at, { hour: "numeric", minute: "2-digit", hourCycle: this.twelve() ? "h12" : "h23" });
    }

    /** Whether the clock has 12 hours: the user's choice, or the language's or the system's own. */
    protected twelve(): boolean {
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

    protected date(at: number): string {
        return this.format(at, { year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA");
    }

    protected minuteOfDay(at: number): number {
        const [hours, minutes] = this.format(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, "en-GB").split(":").map(Number);
        return hours! * 60 + minutes!;
    }

    protected duration(length: number): string {
        const total = Math.max(Math.round(length / MINUTE), 0);
        const [hours, minutes] = [Math.floor(total / 60), total % 60];
        return [
            ...(hours ? [`${hours} ${this.text("unit.hour")}`] : []),
            ...(minutes || !hours ? [`${minutes} ${this.text("unit.minute")}`] : []),
        ].join(" ");
    }

    protected number(value: number, digits: number): string {
        const key = `${this.language()} ${digits}`;
        let format = this.numbers.get(key);
        if (!format) {
            format = new Intl.NumberFormat(this.language(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
            this.numbers.set(key, format);
        }
        return format.format(value);
    }

    protected litres(value: number): string {
        return `${this.number(value, 0)} ${this.text("unit.litre")}`;
    }

    /** What turns the currency into the unit that small costs are shown in, and that unit's name. */
    protected smallUnit(currency: string): { factor: number; unit: string } {
        const hundredth = HUNDREDTHS[currency];
        return hundredth === undefined ? { factor: 1, unit: currency } : { factor: 100, unit: hundredth || this.text("unit.cent") };
    }

    /** A cost without its unit, in hundredths to the nearest one unless it is small, and in whole currency to two decimals. */
    protected amount(value: number, factor: number): string {
        return this.number(value, factor === 1 ? 2 : Math.abs(value) < 9.95 ? 1 : 0);
    }

    protected language(): string {
        return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
    }

    protected text(key: string, values: Record<string, string> = {}): string {
        return Object.entries(values).reduce(
            (text, [name, value]) => text.replace(`{${name}}`, () => value),
            translate(this.language(), key),
        );
    }

    protected iconButton(icon: string, label: string, act: () => void, kind = ""): TemplateResult {
        return html`<button type="button" class="icon-button ${kind}" title=${label} aria-label=${label} @click=${act}>
            <ha-icon icon=${icon}></ha-icon>
        </button>`;
    }

    /** Why there is no device to show. */
    protected trouble(names: DeviceName[] | undefined, ids: string[], beside = false): TemplateResult {
        if (!names) {
            return problem("unavailable", this.text("common.unavailable"), { beside });
        }
        if (ids.length) {
            const text =
                ids.length === 1 ? this.text("common.missing_one") : this.text("common.missing_other", { count: String(ids.length) });
            return problem("missing", text, { ids, beside });
        }
        return problem("setup", this.text(names.length ? "common.none_shown" : "common.no_devices"), { beside });
    }
}
