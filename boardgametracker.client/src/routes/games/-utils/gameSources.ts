import type { Game } from "@/models";
import type { GameLookup } from "@/models/Games/GameLookup";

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

export const toCurrentValues = (game: Game): GameLookup => ({
	title: game.title,
	description: game.description,
	yearPublished: game.yearPublished,
	minPlayers: game.minPlayers,
	maxPlayers: game.maxPlayers,
	minPlayTime: game.minPlayTime,
	maxPlayTime: game.maxPlayTime,
	minAge: game.minAge,
	bggId: game.bggId,
	rating: game.rating,
	weight: game.weight,
	images: [],
});

export const defaultSource = (part: ChoicePart, language: string): GameSource =>
	part === "details" || language.toLowerCase().startsWith("en") ? "bgg" : "claude";

export const hasPart = (values: GameLookup, part: ChoicePart): boolean =>
	part === "details" ? detailFields.some((field) => values[field] !== null) : !!values[part];
