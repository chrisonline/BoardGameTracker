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
}

export interface GameLookup extends GameDetails {
	title: string;
	bggId: number | null;
	images: string[];
}
