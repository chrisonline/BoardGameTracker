import type { GameLookup } from "@/models/Games/GameLookup";

export const gameSources = ["bgg", "claude"] as const;
export const choiceParts = ["title", "details", "description"] as const;
export const detailFields = [
	"yearPublished",
	"minPlayers",
	"maxPlayers",
	"minPlayTime",
	"maxPlayTime",
	"minAge",
] as const;

export type GameSource = (typeof gameSources)[number];
export type ChoicePart = (typeof choiceParts)[number];

export interface GameSources {
	bgg?: GameLookup;
	claude?: GameLookup;
	claudePending: boolean;
}

export const defaultSource = (part: ChoicePart, language: string): GameSource =>
	part === "details" || language.toLowerCase().startsWith("en") ? "bgg" : "claude";

export const hasPart = (values: GameLookup, part: ChoicePart): boolean =>
	part === "details" ? detailFields.some((field) => values[field] !== null) : !!values[part];
