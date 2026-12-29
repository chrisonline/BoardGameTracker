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
		return <ClaudeExpansionsModal open close={close} game={game} />;
	}

	return (
		<ExpansionSelectorModal
			open
			close={close}
			gameId={game.id}
			isLinked={isLinked}
			selectedExpansions={game.expansions.flatMap((x) => (x.bggId === null ? [] : [x.bggId]))}
			onUseClaude={lookupEnabled ? () => setUseClaude(true) : undefined}
		/>
	);
};
