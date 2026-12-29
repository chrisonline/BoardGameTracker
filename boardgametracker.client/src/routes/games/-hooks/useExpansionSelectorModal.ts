import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { type Expansion, type ExpansionLink, QUERY_KEYS } from "@/models";
import { describeExpansionsCall, saveGameExpansionCall } from "@/services/gameService";
import { getGameExpansions } from "@/services/queries/games";
import { isSameExpansion } from "../-utils/expansionTitles";

interface Props {
	gameId: number;
	gameTitle: string;
	owned: Expansion[];
	enabled: boolean;
}

export const useExpansionSelectorModal = ({ gameId, gameTitle, owned, enabled }: Props) => {
	const queryClient = useQueryClient();
	const { i18n } = useTranslation();

	const [expansionQuery] = useQueries({
		queries: [{ ...getGameExpansions(gameId), enabled }],
	});

	const bggIds = useMemo(() => (expansionQuery.data ?? []).map((expansion) => expansion.bggId), [expansionQuery.data]);
	const detailsQuery = useQuery({
		queryKey: ["expansion-details", i18n.language, bggIds],
		queryFn: () => describeExpansionsCall(bggIds, i18n.language),
		enabled: enabled && bggIds.length > 0,
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
	});

	const expansions = useMemo<ExpansionLink[]>(() => {
		const details = new Map(detailsQuery.data?.map((item) => [item.bggId, item]));
		const linkedIds = new Set(owned.map((expansion) => expansion.bggId));
		const free = owned.filter((expansion) => expansion.bggId === null);
		return (expansionQuery.data ?? []).map(({ bggId, title }) => {
			const found = details.get(bggId);
			const names = [title, ...(found?.names ?? [])];
			const index = linkedIds.has(bggId)
				? -1
				: free.findIndex((expansion) => names.some((name) => isSameExpansion(expansion.title, name, gameTitle)));
			const manual = index === -1 ? undefined : free.splice(index, 1)[0];
			return {
				id: bggId,
				value: found?.localTitle ?? title,
				original: title,
				names,
				yearPublished: found?.yearPublished ?? null,
				image: found?.image ?? null,
				manualId: manual?.id,
			};
		});
	}, [expansionQuery.data, detailsQuery.data, owned, gameTitle]);

	const mutateExpasions = useMutation({
		mutationFn: saveGameExpansionCall,
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.game, gameId] });
			queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.games] });
		},
	});

	return {
		expansions,
		isLoading: expansionQuery.isLoading,
		isLoadingDetails: detailsQuery.isFetching,
		saveExpansions: mutateExpasions.mutateAsync,
		isPending: mutateExpasions.isPending,
	};
};
