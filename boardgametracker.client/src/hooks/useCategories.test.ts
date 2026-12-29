import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Game } from "@/models";
import german from "../../public/locales/de-DE/categories.json";
import english from "../../public/locales/en-US/categories.json";
import { categorySlug, useCategories } from "./useCategories";

const texts: Record<string, string> = german;
const i18n = { exists: (key: string) => key.replace("categories:", "") in texts };
const t = (key: string) => texts[key.replace("categories:", "")];

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n }) }));

const game = (...names: string[]) => ({ categories: names.map((name, id) => ({ id, name })) }) as unknown as Game;

describe("useCategories", () => {
	let categories: ReturnType<typeof useCategories>;

	beforeEach(() => {
		categories = renderHook(() => useCategories()).result.current;
	});

	it("translates the categories of BoardGameGeek", () => {
		expect(categories.categoryName("Children's Game")).toBe("Kinderspiel");
		expect(categories.categoryName("Movies / TV / Radio theme")).toBe("Film, TV & Radio");
	});

	it("keeps a category it doesn't know", () => {
		expect(categories.categoryName("Something New")).toBe("Something New");
	});

	it("lists every category once, ordered by the translated name", () => {
		expect(categories.categoryItems([game("Economic", "Animals"), game("Animals", "Dice")])).toEqual([
			{ value: "Animals", label: "Tiere" },
			{ value: "Economic", label: "Wirtschaft" },
			{ value: "Dice", label: "Würfel" },
		]);
	});

	it("finds each text under the slug of its English name", () => {
		for (const [key, name] of Object.entries(english)) expect(categorySlug(name)).toBe(key);
	});
});
