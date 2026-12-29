import { useState } from "react";
import type { Game } from "@/models";
import { ExpansionEditModal } from "./ExpansionEditModal";
import { type AddedExpansion, ExpansionSelectorModal } from "./ExpansionSelectorModal";

interface Props {
	game: Game;
	bggEnabled: boolean;
	lookupEnabled: boolean;
	close: () => void;
}

export const ExpansionPicker = ({ game, bggEnabled, lookupEnabled, close }: Props) => {
	const [added, setAdded] = useState<AddedExpansion[]>([]);
	const [step, setStep] = useState(0);
	const current = added[step];

	if (current) {
		return (
			<ExpansionEditModal
				key={current.expansion.id}
				gameId={game.id}
				gameTitle={game.title}
				expansion={current.expansion}
				bggEnabled={bggEnabled}
				claudeEnabled={lookupEnabled}
				review={{ step: step + 1, total: added.length, claude: current.claude }}
				onDone={() => (step + 1 < added.length ? setStep(step + 1) : close())}
				close={close}
			/>
		);
	}

	return (
		<ExpansionSelectorModal
			open
			close={close}
			gameId={game.id}
			gameTitle={game.title}
			owned={game.expansions}
			isLinked={bggEnabled && game.bggId !== null}
			bggEnabled={bggEnabled}
			lookupEnabled={lookupEnabled}
			onAdded={setAdded}
		/>
	);
};
