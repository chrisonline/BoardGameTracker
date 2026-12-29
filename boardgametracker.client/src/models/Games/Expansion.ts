import type { BoxOrientation } from "../Storage/StorageLocation";
import type { GameDetails } from "./GameLookup";
import type { GameState } from "./GameState";

export interface Expansion extends GameDetails {
	id: number;
	title: string;
	bggId: number | null;
	gameId: number | null;
	image: string | null;
	state: GameState;
	buyingPrice: number | null;
	soldPrice: number | null;
	additionDate: Date | null;
	storedAtLocationId: number | null;
	storageLocationId: number | null;
	storagePosition: number;
	boxOrientation: BoxOrientation;
}

export interface ExpansionUpdate {
	gameId: number;
	expansionBggIds: number[];
	choices: ExpansionChoice[];
}

export interface ExpansionChoice {
	bggId: number;
	title: string | null;
	expansionId: number | null;
}

export interface ExpansionDetailsUpdate extends GameDetails {
	title: string;
	image: string | null;
	bggId: number | null;
}

export interface UpdateExpansion {
	state: GameState;
	buyingPrice: number | null;
	soldPrice: number | null;
	additionDate: Date | null;
}
