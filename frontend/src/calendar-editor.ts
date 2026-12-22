/** The calendar card's visual editor: the devices, the period it opens with and its height. */
import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { PERIODS } from "./calendar";
import { DOMAIN } from "./const";
import { Typing, dropdown, helperOf, typedOnly } from "./editor-parts";
import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { CALENDAR_ROWS, DEFAULT_CALENDAR_ROWS } from "./types";
import type { DeviceName, RunCalendarCardConfig } from "./types";

type FormData = Record<string, unknown>;

const DEFAULTS: FormData = { period: "month", calendar_rows: DEFAULT_CALENDAR_ROWS };

export class RunCalendarCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config: RunCalendarCardConfig = { type: "custom:run-calendar-card" };
    @state() private devices: DeviceName[] = [];
    private asked = false;
    private readonly typing = new Typing(this, () =>
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true })),
    );

    public setConfig(config: RunCalendarCardConfig): void {
        this.config = { ...config };
    }

    protected willUpdate(): void {
        if (this.hass?.callWS && !this.asked) {
            this.asked = true;
            this.hass.callWS<DeviceName[]>({ type: `${DOMAIN}/devices`, unplanned: true }).then(
                (devices) => (this.devices = devices),
                () => undefined,
            );
        }
    }

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass) {
            return nothing;
        }
        const text = (key: string) => translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), key);
        const all = this.devices.map((device) => device.entry_id);
        const options = this.devices.map((device) => ({ value: device.entry_id, label: device.name }));
        const [min, max] = [CALENDAR_ROWS[0], CALENDAR_ROWS[CALENDAR_ROWS.length - 1]];
        const schema = [
            { name: "devices", selector: { select: { multiple: true, mode: "list", options } } },
            dropdown("period", PERIODS, text),
            { name: "calendar_rows", selector: { number: { min, max, step: 1, mode: "box" } } },
        ];
        // A device that is gone isn't among the ones ticked.
        const devices = this.config.devices ? all.filter((id) => this.config.devices!.includes(id)) : all;
        return html`<ha-form
            .hass=${this.hass}
            .data=${{ ...DEFAULTS, ...this.config, devices }}
            .schema=${schema}
            .computeLabel=${(entry: { name: string }) => text(`editor.${entry.name}`)}
            .computeHelper=${(entry: { name: string }) => helperOf(text, entry.name)}
            @value-changed=${(event: CustomEvent<{ value: FormData }>) => {
                event.stopPropagation();
                this.changed({ ...event.detail.value });
            }}
        ></ha-form>`;
    }

    private changed(value: FormData): void {
        const ticked = (value.devices as string[] | undefined) ?? [];
        // Until the devices are read there is nothing to choose from.
        value.devices = this.devices.length ? ticked : this.config.devices;
        if (this.devices.length && this.devices.every((device) => ticked.includes(device.entry_id))) {
            delete value.devices;
        }
        for (const [key, set] of Object.entries(value)) {
            if (set === undefined || set === null || set === "" || DEFAULTS[key] === set) {
                delete value[key];
            }
        }
        const waits = typedOnly(value, this.config, ["calendar_rows"]);
        this.config = value as RunCalendarCardConfig;
        this.typing.changed(waits);
    }
}

if (!customElements.get("run-calendar-card-editor")) {
    customElements.define("run-calendar-card-editor", RunCalendarCardEditor);
}

declare global {
    interface HTMLElementTagNameMap {
        "run-calendar-card-editor": RunCalendarCardEditor;
    }
}
