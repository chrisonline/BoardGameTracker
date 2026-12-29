import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryInvalidator } from "@/hooks/useQueryInvalidator";
import type { Expansion } from "@/models";
import type { ExpansionLookup } from "@/models/Games/ExpansionLookup";
import { useToasts } from "@/routes/-hooks/useToasts";
import { addManualExpansionCall, lookupExpansionsCall } from "@/services/gameService";
import { uploadImageCall } from "@/services/imageService";
import { apiErrorMessage } from "@/utils/errorUtils";
import { toCoverFile } from "../-utils/coverFiles";
import { noDetails } from "../-utils/gameSources";

interface Props {
	gameId: number;
	gameTitle: string;
}

export const useClaudeExpansions = ({ gameId, gameTitle }: Props) => {
	const { i18n } = useTranslation();
	const invalidator = useQueryInvalidator();
	const { successToast, errorToast } = useToasts();
	const [startedAt, setStartedAt] = useState(0);

	const query = useQuery({
		queryKey: ["expansion-lookup", gameTitle, i18n.language],
		queryFn: () => lookupExpansionsCall(gameTitle, i18n.language),
		enabled: startedAt > 0,
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
	});

	const addMutation = useMutation({
		mutationFn: async (expansions: ExpansionLookup[]) => {
			const added: Expansion[] = [];
			for (const { title, image, yearPublished } of expansions) {
				const file = image ? toCoverFile(image, "expansion.webp", "image/webp") : null;
				const path = file ? await uploadImageCall({ type: 1, file }) : null;
				added.push(await addManualExpansionCall(gameId, title, path ?? null, { ...noDetails, yearPublished }));
			}
			return added;
		},
		onSuccess: () => successToast("expansions:manual.successfull"),
		onError: (error) => errorToast(apiErrorMessage(error, "expansions:manual.failed")),
		onSettled: () => invalidator.invalidateGame(gameId),
	});

	return {
		expansions: query.data,
		isLoading: query.isFetching,
		error: query.error ? apiErrorMessage(query.error, "error:game-lookup.failed") : null,
		search: () => {
			setStartedAt(Date.now());
			if (startedAt > 0) query.refetch();
		},
		startedAt,
		addExpansions: addMutation.mutateAsync,
		isAdding: addMutation.isPending,
	};
};
