export const expansionSorts = ["year", "year-desc", "title"] as const;
export type ExpansionSort = (typeof expansionSorts)[number];

interface Sortable {
	title: string;
	yearPublished: number | null;
}

export const sortExpansions = <T extends Sortable>(items: T[], sort: ExpansionSort): T[] => {
	const byTitle = (a: T, b: T) => a.title.localeCompare(b.title, undefined, { numeric: true });
	if (sort === "title") return items.toSorted(byTitle);
	const direction = sort === "year" ? 1 : -1;
	return items.toSorted((a, b) => {
		if (a.yearPublished === b.yearPublished) return byTitle(a, b);
		if (a.yearPublished === null) return 1;
		if (b.yearPublished === null) return -1;
		return (a.yearPublished - b.yearPublished) * direction;
	});
};
