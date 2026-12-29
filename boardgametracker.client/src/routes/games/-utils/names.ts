export const joinNames = (names: string[]): string => {
	if (!names.some((name) => name.includes(","))) return names.join(", ");
	return names.length === 1 ? `${names[0]};` : names.join("; ");
};

export const splitNames = (text: string): string[] => [
	...new Set(
		text
			.split(text.includes(";") ? ";" : ",")
			.map((name) => name.trim())
			.filter(Boolean),
	),
];
