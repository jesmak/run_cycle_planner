import { expect, it } from "vitest";

import en from "../src/localize/languages/en.json";
import fi from "../src/localize/languages/fi.json";

const texts = (language: object) =>
    Object.entries(language).flatMap(([group, entries]) =>
        Object.entries(entries as Record<string, string>).map(([key, text]) => [`${group}.${key}`, text] as const),
    );

it("has the same texts with the same values in each language", () => {
    const shape = (language: object) => texts(language).map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]);
    expect(shape(fi)).toEqual(shape(en));
});
