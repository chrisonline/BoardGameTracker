import { useMutation } from "@tanstack/react-query";
import { useToasts } from "@/routes/-hooks/useToasts";
import { lookupGameCall } from "@/services/gameService";
import { apiErrorMessage } from "@/utils/errorUtils";

export const useGameLookup = () => {
	const { errorToast } = useToasts();

	const lookupMutation = useMutation({
		mutationFn: ({ title, language }: { title: string; language: string }) => lookupGameCall(title, language),
		onError: (error) => {
			errorToast(apiErrorMessage(error, "error:game-lookup.failed"));
		},
	});

	return {
		lookup: lookupMutation.mutate,
		isPending: lookupMutation.isPending,
		result: lookupMutation.data,
	};
};
