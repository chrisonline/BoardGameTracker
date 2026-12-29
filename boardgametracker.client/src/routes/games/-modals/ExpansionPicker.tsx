import { useState } from "react";
import type { Game } from "@/models";
import { ClaudeExpansionsModal } from "./ClaudeExpansionsModal";
import { ExpansionSelectorModal } from "./ExpansionSelectorModal";

interface Props {
	game: Game;
	bggEnabled: boolean;
	lookupEnabled: boolean;
	close: () => void;
}

export const ExpansionPicker = ({ game, bggEnabled, lookupEnabled, close }: Props) => {
	const isLinked = bggEnabled && game.bggId !== null;
	const [useClaude, setUseClaude] = useState(lookupEnabled && !isLinked);

	if (useClaude) {
		return <ClaudeExpansionsModal open close={close} game={game} isLinked={isLinked} />;
	}

	return (
		<ExpansionSelectorModal
			open
			close={close}
			gameId={game.id}
			isLinked={isLinked}
			gameTitle={game.title}
			owned={game.expansions}
			onUseClaude={lookupEnabled ? () => setUseClaude(true) : undefined}
		/>
	);
};
