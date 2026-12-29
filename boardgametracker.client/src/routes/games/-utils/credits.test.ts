import { describe, expect, it } from "vitest";
import { type Expansion, type Game, PersonType } from "@/models";
import { creditOptions, expansionCredits, matchesCredits } from "./credits";
import { joinNames, splitNames } from "./names";

const expansion = (designers: string[], publishers: string[]) => ({ designers, publishers }) as unknown as Expansion;
const catan = {
	people: [
		{ id: 1, name: "Klaus Teuber", type: PersonType.Designer },
		{ id: 2, name: "KOSMOS", type: PersonType.Publisher },
		{ id: 3, name: "Volkan Baga", type: PersonType.Artist },
	],
	expansions: [expansion(["Benjamin Teuber"], [])],
} as unknown as Game;

describe("credits", () => {
	it.each([[["Klaus Teuber", "Benjamin Teuber"]], [["Korea Boardgames Co., Ltd."]], [["Asmodee", "Foo, Inc."]], [[]]])(
		"keeps the names %j through the text field",
		(names) => {
			expect(splitNames(joinNames(names))).toEqual(names);
		},
	);

	it("lists every designer and publisher once, without illustrators", () => {
		expect(creditOptions([catan, catan])).toEqual({
			designers: ["Benjamin Teuber", "Klaus Teuber"],
			publishers: ["KOSMOS"],
		});
	});

	it("uses the base game where the expansion names nobody", () => {
		const credits = expansionCredits(catan, catan.expansions[0]);
		expect(matchesCredits(credits, "Benjamin Teuber", "KOSMOS")).toBe(true);
		expect(matchesCredits(credits, "Klaus Teuber", undefined)).toBe(false);
	});
});
