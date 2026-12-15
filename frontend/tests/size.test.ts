import { expect, it } from "vitest";

import { cardHeight, selectorOf } from "../src/types";

const config = (changes = {}) => ({ type: "custom:run-cycle-card", ...changes });

it("takes whole rows by its settings", () => {
    expect([1, 2, 3].map((chart_rows) => cardHeight(config({ chart_rows }), 3))).toEqual([504, 568, 632]);
    expect([1, 2, 3].map((chart_rows) => cardHeight(config({ chart_rows, selector: "menu" }), 3))).toEqual([440, 504, 568]);
    expect(cardHeight(config({ list_rows: 2 }), 9)).toBeLessThan(cardHeight(config(), 9));
    expect(cardHeight(config(), 1)).toBe(cardHeight(config({ selector: "menu" }), 5));
});

it("has a list where the segments don't fit", () => {
    expect(selectorOf(config({ selector: "segments" }), 8)).toBe("segments");
    expect(selectorOf(config({ selector: "segments" }), 9)).toBe("list");
    expect(selectorOf(config(), 1)).toBeUndefined();
});
