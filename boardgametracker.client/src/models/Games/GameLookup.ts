export interface GameLookup {
	title: string;
	description: string | null;
	yearPublished: number | null;
	minPlayers: number | null;
	maxPlayers: number | null;
	minPlayTime: number | null;
	maxPlayTime: number | null;
	minAge: number | null;
	bggId: number | null;
	rating: number | null;
	weight: number | null;
	images: string[];
}
