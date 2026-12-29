import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { BgtSelectItem, Game } from "@/models";

export const categorySlug = (name: string) =>
	name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

export const useCategories = () => {
	const { t, i18n } = useTranslation("categories");

	const categoryName = useCallback(
		(name: string) => {
			const key = `categories:${categorySlug(name)}`;
			return i18n.exists(key) ? t(key) : name;
		},
		[t, i18n],
	);

	const categoryItems = useCallback(
		(games: Pick<Game, "categories">[]): BgtSelectItem[] =>
			[...new Set(games.flatMap((game) => game.categories.map((category) => category.name)))]
				.map((name) => ({ value: name, label: categoryName(name) }))
				.sort((a, b) => a.label.localeCompare(b.label)),
		[categoryName],
	);

	return { categoryName, categoryItems };
};
