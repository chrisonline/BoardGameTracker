import { type GameDetails, type GameLookup, type LookupPart, lookupParts } from "@/models/Games/GameLookup";

export { type LookupPart, lookupParts };

export const gameSources = ["current", "bgg", "claude"] as const;
export const choiceParts = ["title", "details", "description"] as const;
export const detailFields = [
	"yearPublished",
	"minPlayers",
	"maxPlayers",
	"minPlayTime",
	"maxPlayTime",
	"minAge",
] as const;

export const creditFields = ["designers", "publishers"] as const;
export const statFields = ["bggId", "rating", "weight"] as const;

export type GameSource = (typeof gameSources)[number];
export type ChoicePart = (typeof choiceParts)[number];

export interface GameSources {
	current?: GameLookup;
	bgg?: GameLookup;
	claude?: GameLookup;
	claudePending: boolean;
}

export type CurrentValues = GameDetails & Pick<GameLookup, "title" | "bggId">;

export const noDetails: GameDetails = {
	description: null,
	yearPublished: null,
	minPlayers: null,
	maxPlayers: null,
	minPlayTime: null,
	maxPlayTime: null,
	minAge: null,
	rating: null,
	weight: null,
	designers: [],
	publishers: [],
};

export const toGameDetails = (values: GameDetails): GameDetails => ({
	description: values.description,
	yearPublished: values.yearPublished,
	minPlayers: values.minPlayers,
	maxPlayers: values.maxPlayers,
	minPlayTime: values.minPlayTime,
	maxPlayTime: values.maxPlayTime,
	minAge: values.minAge,
	rating: values.rating,
	weight: values.weight,
	designers: values.designers,
	publishers: values.publishers,
});

export const toCurrentValues = (game: CurrentValues): GameLookup => ({
	...toGameDetails(game),
	title: game.title,
	bggId: game.bggId,
	images: [],
});

export const defaultSource = (part: ChoicePart, language: string): GameSource =>
	part === "details" || language.toLowerCase().startsWith("en") ? "bgg" : "claude";

export const hasPart = (values: GameLookup, part: ChoicePart): boolean =>
	part === "details"
		? detailFields.some((field) => values[field] !== null) || creditFields.some((field) => values[field].length > 0)
		: !!values[part];

export const suggestedParts = (current: GameLookup | undefined, hasCover: boolean): readonly LookupPart[] => {
	const missing = lookupParts.filter((part) => {
		if (part === "covers") return !hasCover;
		if (part === "description") return !current?.description;
		return (
			!current ||
			detailFields.some((field) => current[field] === null) ||
			creditFields.some((field) => current[field].length === 0)
		);
	});
	return missing.length > 0 ? missing : lookupParts;
};

export const mergeLookup = (
	previous: GameLookup | undefined,
	found: GameLookup,
	parts: readonly LookupPart[],
): GameLookup => {
	const kept: GameLookup = previous ?? { ...noDetails, title: found.title, bggId: null, images: [] };
	return {
		...kept,
		...(parts.includes("details") && { ...toGameDetails(found), description: kept.description }),
		...(parts.includes("description") && { description: found.description }),
		...(parts.includes("covers") && { images: found.images }),
		title: found.title,
	};
};
