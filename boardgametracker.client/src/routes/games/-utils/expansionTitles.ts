export const titleWords = (title: string) =>
	title
		.toLowerCase()
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

const withoutBase = (title: string, base: string) => {
	const own = titleWords(title);
	return own.startsWith(`${base} `) ? own.slice(base.length + 1) : own;
};

export const isSameExpansion = (first: string, second: string, gameTitle: string): boolean => {
	const base = titleWords(gameTitle);
	return withoutBase(first, base) === withoutBase(second, base);
};
