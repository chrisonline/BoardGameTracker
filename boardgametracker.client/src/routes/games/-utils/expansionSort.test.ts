import { describe, expect, it } from "vitest";
import { sortExpansions } from "./expansionSort";

const items = [
	{ title: "Without year", yearPublished: null },
	{ title: "Cities", yearPublished: 1998 },
	{ title: "Seafarers 10", yearPublished: 1997 },
	{ title: "Seafarers 2", yearPublished: 1997 },
];
const titles = (sort: Parameters<typeof sortExpansions>[1]) => sortExpansions(items, sort).map(({ title }) => title);

describe("sortExpansions", () => {
	it("sorts by year with unknown years last in both directions", () => {
		expect(titles("year")).toEqual(["Seafarers 2", "Seafarers 10", "Cities", "Without year"]);
		expect(titles("year-desc")).toEqual(["Cities", "Seafarers 2", "Seafarers 10", "Without year"]);
	});

	it("sorts by title", () => {
		expect(titles("title")).toEqual(["Cities", "Seafarers 2", "Seafarers 10", "Without year"]);
	});
});
