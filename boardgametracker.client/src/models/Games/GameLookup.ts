export const lookupParts = ["details", "description", "covers"] as const;
export type LookupPart = (typeof lookupParts)[number];

export interface GameDetails {
	description: string | null;
	yearPublished: number | null;
	minPlayers: number | null;
	maxPlayers: number | null;
	minPlayTime: number | null;
	maxPlayTime: number | null;
	minAge: number | null;
	rating: number | null;
	weight: number | null;
	designers: string[];
	publishers: string[];
}

export interface GameLookup extends GameDetails {
	title: string;
	bggId: number | null;
	images: string[];
}
