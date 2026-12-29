import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";
import type { GameLookup } from "@/models/Games/GameLookup";
import { type CurrentValues, type GameSources, toCurrentValues } from "../-utils/gameSources";
import { useGameLookup } from "./useGameLookup";
import { useGameSearch } from "./useGameSearch";

interface Options {
	baseGame?: string;
	claude?: GameLookup;
}

export const useGameRefresh = (game?: CurrentValues, { baseGame, claude }: Options = {}) => {
	const { i18n } = useTranslation();
	const { search, isSearching, results, loadDetails, isLoadingDetails, details } = useGameSearch();
	const { lookup, isPending, result } = useGameLookup();
	const [isPicking, setIsPicking] = useState(false);
	const current = useMemo(() => game && toCurrentValues(game), [game]);

	const sources: GameSources = {
		current,
		bgg: details,
		claude: result ?? claude,
		claudePending: isPending,
	};

	const loadBgg = (bggId: number) => {
		setIsPicking(false);
		loadDetails({ bggId, language: i18n.language });
	};

	return {
		sources,
		loadBgg,
		searchBgg: (title: string) => {
			setIsPicking(true);
			search(title.replace(/[^\p{L}\p{N}'’&]+/gu, " ").trim() || title);
		},
		askClaude: (title: string) => lookup({ title, language: i18n.language, baseGame }),
		select: (result: BggSearchResult) => loadBgg(result.bggId),
		results: isPicking && !isSearching ? results : undefined,
		isBggBusy: isSearching || isLoadingDetails,
		isClaudeBusy: isPending,
	};
};

export type GameRefresh = ReturnType<typeof useGameRefresh>;
