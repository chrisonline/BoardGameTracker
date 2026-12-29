import { useMutation } from "@tanstack/react-query";
import { useToasts } from "@/routes/-hooks/useToasts";
import { getBggDetailsCall, searchBggCall } from "@/services/gameService";
import { apiErrorMessage } from "@/utils/errorUtils";

export const useGameSearch = () => {
	const { errorToast } = useToasts();
	const onError = (error: unknown) => {
		errorToast(apiErrorMessage(error, "game:new.search.failed"));
	};

	const searchMutation = useMutation({ mutationFn: searchBggCall, onError });
	const detailsMutation = useMutation({
		mutationFn: ({ bggId, language }: { bggId: number; language: string }) => getBggDetailsCall(bggId, language),
		onError,
	});

	return {
		search: searchMutation.mutate,
		isSearching: searchMutation.isPending,
		results: searchMutation.data,
		loadDetails: detailsMutation.mutate,
		isLoadingDetails: detailsMutation.isPending,
		details: detailsMutation.data,
	};
};
