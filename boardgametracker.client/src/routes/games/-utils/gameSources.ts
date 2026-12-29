import type { GameDetails, GameLookup } from "@/models/Games/GameLookup";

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
	part === "details" ? detailFields.some((field) => values[field] !== null) : !!values[part];
