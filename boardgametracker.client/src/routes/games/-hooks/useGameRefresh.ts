import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Game } from "@/models";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";
import { type GameSources, toCurrentValues } from "../-utils/gameSources";
import { useGameLookup } from "./useGameLookup";
import { useGameSearch } from "./useGameSearch";

export const useGameRefresh = (game?: Game, baseGame?: string) => {
	const { i18n } = useTranslation();
	const { search, isSearching, results, loadDetails, isLoadingDetails, details } = useGameSearch();
	const { lookup, isPending, result } = useGameLookup();
	const [isPicking, setIsPicking] = useState(false);
	const current = useMemo(() => game && toCurrentValues(game), [game]);

	const sources: GameSources = {
		current,
		bgg: details,
		claude: result,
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
