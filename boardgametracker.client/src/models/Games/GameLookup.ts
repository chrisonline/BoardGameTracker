export interface GameLookup {
	title: string;
	description: string | null;
	yearPublished: number | null;
	minPlayers: number | null;
	maxPlayers: number | null;
	minPlayTime: number | null;
	maxPlayTime: number | null;
	minAge: number | null;
	images: string[];
}
