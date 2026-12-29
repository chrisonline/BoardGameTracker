export interface ExpansionLink {
	id: number;
	value: string;
	original: string;
	names: string[];
	yearPublished: number | null;
	image: string | null;
	manualId?: number;
}

export interface ExpansionData {
	title: string;
	bggId: number;
}
