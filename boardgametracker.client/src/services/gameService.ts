import type {
	CreateGame,
	Expansion,
	ExpansionData,
	ExpansionDetailsUpdate,
	ExpansionUpdate,
	UpdateExpansion,
} from "@/models/";
import type { BggExpansion } from "@/models/Games/BggExpansion";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";
import type { ExpansionLookup } from "@/models/Games/ExpansionLookup";
import type { GameDetails, GameLookup, LookupPart } from "@/models/Games/GameLookup";
import type { ShameStatistics } from "@/models/Games/ShameStatistics";
import type {
	BggSearch,
	CsvImportResult,
	Game,
	GamePrice,
	GameStatistics,
	ImportGame,
	Session,
	Shame,
} from "../models";
import { axiosInstance } from "../utils/axiosInstance";

const domain = "game";

export const getGamesCall = (): Promise<Game[]> => {
	return axiosInstance.get<Game[]>(domain).then((response) => {
		return response.data;
	});
};

export const saveGameCall = (game: CreateGame): Promise<Game> => {
	return axiosInstance.post<Game>(domain, { ...game }).then((response) => {
		return response.data;
	});
};

export const getGameCall = (id: number): Promise<Game> => {
	return axiosInstance.get<Game>(`${domain}/${id}`).then((response) => {
		return response.data;
	});
};

export const getGameSessionsCall = (id: number, count?: number): Promise<Session[]> => {
	return axiosInstance.get<Session[]>(`${domain}/${id}/sessions`, { params: { count } }).then((response) => {
		return response.data;
	});
};

export const searchBggCall = (name: string): Promise<BggSearchResult[]> => {
	return axiosInstance
		.get<BggSearchResult[]>(`${domain}/bgg/search`, { params: { name }, timeout: 60000 })
		.then((response) => {
			return response.data;
		});
};

export const getBggDetailsCall = (bggId: number, language: string): Promise<GameLookup> => {
	return axiosInstance
		.get<GameLookup>(`${domain}/bgg/${bggId}`, { params: { language }, timeout: 60000 })
		.then((response) => response.data);
};

export const addGameWithBggCall = (search: BggSearch): Promise<Game> => {
	return axiosInstance.post<Game>(`${domain}/bgg/search`, { ...search }).then((response) => {
		return response.data;
	});
};

export const lookupGameCall = (
	title: string,
	language: string,
	baseGame?: string,
	parts?: LookupPart[],
): Promise<GameLookup> => {
	return axiosInstance
		.post<GameLookup>(`${domain}/lookup`, { title, language, baseGame, parts }, { timeout: 180000 })
		.then((response) => response.data);
};

export const lookupExpansionsCall = (game: string, language: string): Promise<ExpansionLookup[]> => {
	return axiosInstance
		.post<ExpansionLookup[]>(`${domain}/lookup/expansions`, { game, language }, { timeout: 180000 })
		.then((response) => response.data);
};

export const getBggCollectionCall = (username: string): Promise<ImportGame[]> => {
	return axiosInstance.get<ImportGame[]>(`${domain}/bgg/import`, { params: { username } }).then((response) => {
		return response.data;
	});
};

export const getGameStatisticsCall = (id: number): Promise<GameStatistics> => {
	return axiosInstance.get<GameStatistics>(`${domain}/${id}/statistics`).then((response) => {
		return response.data;
	});
};

export const getGamePriceCall = (id: number, refresh = false): Promise<GamePrice> => {
	return axiosInstance.get<GamePrice>(`${domain}/${id}/price`, { params: { refresh } }).then((response) => {
		return response.data;
	});
};

export const getTrackedPricesCall = (refresh = false): Promise<GamePrice[]> => {
	return axiosInstance.get<GamePrice[]>(`${domain}/prices/tracked`, { params: { refresh } }).then((response) => {
		return response.data;
	});
};

export const createWatchCall = (id: number, url: string): Promise<Game> => {
	return axiosInstance.post<Game>(`${domain}/${id}/watch`, { url }).then((response) => {
		return response.data;
	});
};

export const deleteGameCall = (id: number): Promise<void> => {
	return axiosInstance.delete(`${domain}/${id}`);
};

export const updateGameCall = (game: Game): Promise<Game> => {
	return axiosInstance.put<Game>(domain, { ...game }).then((response) => {
		return response.data;
	});
};

export const getGameExpansionsCall = (id: number): Promise<ExpansionData[]> => {
	return axiosInstance.get<ExpansionData[]>(`${domain}/${id}/expansions`).then((response) => {
		return response.data;
	});
};

export const describeExpansionsCall = (bggIds: number[], language: string): Promise<BggExpansion[]> => {
	return axiosInstance
		.post<BggExpansion[]>(`${domain}/bgg/expansions`, { bggIds: bggIds.slice(0, 500), language }, { timeout: 180000 })
		.then((response) => response.data);
};

export const updateExpansionDetailsCall = (
	gameId: number,
	id: number,
	details: ExpansionDetailsUpdate,
): Promise<Expansion> => {
	return axiosInstance
		.put<Expansion>(`${domain}/${gameId}/expansion/${id}/details`, details)
		.then((response) => response.data);
};

export const saveGameExpansionCall = (expansionUpdate: ExpansionUpdate): Promise<Expansion[]> => {
	return axiosInstance
		.post<Expansion[]>(`${domain}/${expansionUpdate.gameId}/expansions`, {
			expansionBggIds: expansionUpdate.expansionBggIds,
			choices: expansionUpdate.choices,
		})
		.then((response) => {
			return response.data;
		});
};

export const uploadCsvImportCall = (file: File): Promise<CsvImportResult> => {
	const formData = new FormData();
	formData.append("file", file);
	return axiosInstance
		.post<CsvImportResult>(`${domain}/import/csv`, formData, {
			headers: { "Content-Type": "multipart/form-data" },
			timeout: 120000,
		})
		.then((response) => response.data);
};

export const importGamesCall = (games: ImportGame[]): Promise<boolean> => {
	return axiosInstance
		.post<boolean>(`${domain}/bgg/import`, { games: [...games] }, { timeout: 120000 })
		.then((response) => {
			return response.data;
		});
};

export const addManualExpansionCall = (
	gameId: number,
	title: string,
	image: string | null,
	details?: GameDetails,
): Promise<Expansion> => {
	return axiosInstance
		.post<Expansion>(`${domain}/${gameId}/expansions/manual`, { ...details, title, image })
		.then((response) => response.data);
};

export const updateExpansionCall = (gameId: number, id: number, expansion: UpdateExpansion): Promise<Expansion> => {
	return axiosInstance
		.put<Expansion>(`${domain}/${gameId}/expansion/${id}`, expansion)
		.then((response) => response.data);
};

export const deleteExpansionCall = (id: number, gameId: number): Promise<void> => {
	return axiosInstance.delete(`${domain}/${gameId}/expansion/${id}`);
};

const monthsParams = (months?: number) => (months === undefined ? undefined : { months });

export const getShamesCall = (months?: number): Promise<Shame[]> => {
	return axiosInstance.get<Shame[]>(`${domain}/shames`, { params: monthsParams(months) }).then((response) => {
		return response.data;
	});
};

export const getShameStatisticsCall = (months?: number): Promise<ShameStatistics> => {
	return axiosInstance
		.get<ShameStatistics>(`${domain}/shames/statistics`, { params: monthsParams(months) })
		.then((response) => {
			return response.data;
		});
};
