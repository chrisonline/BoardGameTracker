import { useTranslation } from "react-i18next";
import type { Expansion } from "@/models";

const range = (min: number | null, max: number | null) => (min === max ? `${min}` : `${min}–${max}`);

export const ExpansionFacts = ({ expansion }: { expansion: Expansion }) => {
	const { t } = useTranslation("game");
	const { yearPublished, minPlayers, maxPlayers, minPlayTime, maxPlayTime, minAge } = expansion;
	const facts = [
		yearPublished,
		minPlayers && t("expansions.facts.players", { range: range(minPlayers, maxPlayers) }),
		minPlayTime && t("expansions.facts.time", { range: range(minPlayTime, maxPlayTime) }),
		minAge && t("expansions.facts.age", { age: minAge }),
	].filter(Boolean);

	return facts.length === 0 ? null : <p className="text-xs text-white/60">{facts.join(" · ")}</p>;
};
