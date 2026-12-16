import { expect, it } from "vitest";

import "../src/editor";
import type { HomeAssistant } from "../src/hass";
import type { RunCycleCardConfig } from "../src/types";

/** The configuration after the form gives the changes, on a device list of two. */
async function edited(config: Partial<RunCycleCardConfig>, changes: Record<string, unknown>) {
    const editor = document.createElement("run-cycle-card-editor");
    editor.setConfig({ type: "custom:run-cycle-card", ...config });
    const devices = ["washer", "dryer"].map((entry_id) => ({ entry_id, name: entry_id, icon: null }));
    editor.hass = { states: {}, locale: { language: "en" }, callWS: () => Promise.resolve(devices) } as unknown as HomeAssistant;
    document.body.append(editor);
    await editor.updateComplete;
    await editor.updateComplete;
    let result: RunCycleCardConfig | undefined;
    editor.addEventListener("config-changed", (event) => (result = (event as CustomEvent<{ config: RunCycleCardConfig }>).detail.config));
    const form = editor.shadowRoot!.querySelector("ha-form") as HTMLElement & { data: Record<string, unknown> };
    form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...changes } } }));
    return result;
}

it("gives a line one device", async () => {
    const line = { type: "custom:run-cycle-card", layout: "line" };
    expect(await edited({}, { layout: "line" })).toEqual({ ...line, devices: ["washer"] });
    expect(await edited({ layout: "line", devices: ["washer"] }, { device: "dryer" })).toEqual({ ...line, devices: ["dryer"] });
});

it("leaves every device out of the configuration", async () => {
    expect(await edited({ devices: ["washer"] }, { devices: ["washer", "dryer"] })).toEqual({ type: "custom:run-cycle-card" });
});
