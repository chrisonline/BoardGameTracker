import { describe, expect, it } from "vitest";
import { choiceParts, defaultSource } from "./gameSources";

describe("defaultSource", () => {
	it.each([
		["en-US", ["bgg", "bgg", "bgg"]],
		["de-DE", ["claude", "bgg", "claude"]],
		["nl-NL", ["claude", "bgg", "claude"]],
	])("picks the sources for %s", (language, expected) => {
		expect(choiceParts.map((part) => defaultSource(part, language))).toEqual(expected);
	});
});
