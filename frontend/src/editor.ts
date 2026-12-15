/** The card's visual editor, in the shared order: the title, the devices and how one is chosen, and the chart. */
import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { DOMAIN } from "./const";
import { Typing, dropdown, helperOf, listRowsField, typedOnly } from "./editor-parts";
import type { HomeAssistant } from "./hass";
import { browserLanguage, translate } from "./localize/localize";
import { CHART_ROWS, DEFAULT_CHART_ROWS, MAX_SEGMENTS, SELECTORS, selectorOf } from "./types";
import type { DeviceName, RunCycleCardConfig } from "./types";

type FormData = Record<string, unknown>;

const DEFAULTS: FormData = { selector: "list", chart_rows: DEFAULT_CHART_ROWS };
const TYPED = ["title", "list_rows", "chart_rows", "price_low", "price_high"];

export class RunCycleCardEditor extends LitElement {
    @property({ attribute: false }) public hass?: HomeAssistant;
    @state() private config: RunCycleCardConfig = { type: "custom:run-cycle-card" };
    @state() private devices: DeviceName[] = [];
    private asked = false;
    private readonly typing = new Typing(this, () =>
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true })),
    );

    public setConfig(config: RunCycleCardConfig): void {
        this.config = { ...config };
    }

    protected willUpdate(): void {
        if (this.hass?.callWS && !this.asked) {
            this.asked = true;
            this.hass.callWS<DeviceName[]>({ type: `${DOMAIN}/devices` }).then(
                (devices) => (this.devices = devices),
                () => undefined,
            );
        }
    }

    /** The devices ticked. One that is gone isn't among them. */
    private shown(): string[] {
        const all = this.devices.map((device) => device.entry_id);
        return this.config.devices ? all.filter((id) => this.config.devices!.includes(id)) : all;
    }

    protected render(): TemplateResult | typeof nothing {
        if (!this.hass) {
            return nothing;
        }
        const text = (key: string) => this.text(key);
        const shown = this.shown();
        const selector = selectorOf(this.config, shown.length);
        const price = (name: string) => ({ name, selector: { number: { step: "any", mode: "box" } } });
        const schema = [
            { name: "title", selector: { text: {} } },
            {
                name: "devices",
                selector: {
                    select: {
                        multiple: true,
                        mode: "list",
                        options: this.devices.map((device) => ({ value: device.entry_id, label: device.name })),
                    },
                },
            },
            ...(selector
                ? [
                      dropdown(
                          "selector",
                          SELECTORS.filter((value) => value !== "segments" || shown.length <= MAX_SEGMENTS),
                          text,
                      ),
                  ]
                : []),
            ...(selector === "list" ? listRowsField(false) : []),
            {
                name: "chart_rows",
                selector: { number: { min: CHART_ROWS[0], max: CHART_ROWS[CHART_ROWS.length - 1], step: 1, mode: "box" } },
            },
            price("price_low"),
            price("price_high"),
        ];
        return html`<ha-form
            .hass=${this.hass}
            .data=${{ ...DEFAULTS, ...this.config, devices: shown, ...(selector ? { selector } : {}) }}
            .schema=${schema}
            .computeLabel=${(entry: { name: string }) => this.text(`editor.${entry.name}`)}
            .computeHelper=${(entry: { name: string }) => helperOf(text, entry.name)}
            @value-changed=${(event: CustomEvent<{ value: FormData }>) => {
                event.stopPropagation();
                this.changed({ ...event.detail.value });
            }}
        ></ha-form>`;
    }

    private changed(value: FormData): void {
        const ticked = (value.devices as string[] | undefined) ?? [];
        if (this.devices.every((device) => ticked.includes(device.entry_id))) {
            delete value.devices;
        }
        // The form shows the list where the segments don't fit, and the choice stays for when they do.
        if (this.config.selector === "segments" && this.shown().length > MAX_SEGMENTS && value.selector === "list") {
            value.selector = "segments";
        }
        for (const [key, set] of Object.entries(value)) {
            if (set === undefined || set === null || set === "" || DEFAULTS[key] === set) {
                delete value[key];
            }
        }
        const waits = typedOnly(value, this.config, TYPED);
        this.config = value as RunCycleCardConfig;
        this.typing.changed(waits);
    }

    private text(key: string): string {
        return translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), key);
    }
}

if (!customElements.get("run-cycle-card-editor")) {
    customElements.define("run-cycle-card-editor", RunCycleCardEditor);
}

declare global {
    interface HTMLElementTagNameMap {
        "run-cycle-card-editor": RunCycleCardEditor;
    }
}
