import { describe, expect, it } from "vitest";
import { isSameExpansion } from "./expansionTitles";

describe("isSameExpansion", () => {
	it.each([
		["Pearlbrook", "Everdell: Pearlbrook", true],
		["everdell – pearlbrook", "Everdell: Pearlbrook", true],
		["Everdell: Pearlbrook", "Everdell: Newleaf", false],
		["Everdell: Pearlbrook", "Everdell: Pearlbrook Extra", false],
	])("compares %s with %s", (first, second, expected) => {
		expect(isSameExpansion(first, second, "Everdell")).toBe(expected);
	});
});
