export interface BggSearchResult {
	bggId: number;
	title: string;
	matchedTitle: string | null;
	yearPublished: number | null;
	image: string | null;
	isExpansion: boolean;
}
