import { useMutation } from "@tanstack/react-query";
import type { LookupPart } from "@/models/Games/GameLookup";
import { useToasts } from "@/routes/-hooks/useToasts";
import { lookupGameCall } from "@/services/gameService";
import { apiErrorMessage } from "@/utils/errorUtils";

interface LookupRequest {
	title: string;
	language: string;
	baseGame?: string;
	parts?: LookupPart[];
}

export const useGameLookup = () => {
	const { errorToast } = useToasts();

	const lookupMutation = useMutation({
		mutationFn: ({ title, language, baseGame, parts }: LookupRequest) =>
			lookupGameCall(title, language, baseGame, parts),
		onError: (error) => {
			errorToast(apiErrorMessage(error, "error:game-lookup.failed"));
		},
	});

	return {
		lookup: lookupMutation.mutate,
		isPending: lookupMutation.isPending,
		startedAt: lookupMutation.submittedAt,
		result: lookupMutation.data,
		reset: lookupMutation.reset,
	};
};
