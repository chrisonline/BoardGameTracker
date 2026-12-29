import { useTranslation } from "react-i18next";
import Award from "@/assets/icons/award.svg?react";
import BarChart from "@/assets/icons/bar-chart.svg?react";
import Calendar from "@/assets/icons/calendar.svg?react";
import Clock from "@/assets/icons/clock.svg?react";
import Home from "@/assets/icons/home.svg?react";
import Pencil from "@/assets/icons/pencil.svg?react";
import User from "@/assets/icons/user.svg?react";
import Users from "@/assets/icons/users.svg?react";
import { useDurationRange } from "@/hooks/useDurationRange";
import type { GameDetails } from "@/models/Games/GameLookup";
import { formatDecimal } from "@/utils/numberUtils";
import { formatRange } from "@/utils/rangeUtils";
import type { Credits } from "../-utils/credits";
import { CreditNames } from "./CreditNames";
import { FactGroup, FactRow } from "./FactRow";

interface Props extends Credits {
	details: Omit<GameDetails, keyof Credits>;
	uiLanguage: string;
}

export const GameAboutCard = ({ details, designers, publishers, uiLanguage }: Props) => {
	const { t } = useTranslation(["common", "game"]);
	const players = formatRange(details.minPlayers, details.maxPlayers);
	const durationRange = useDurationRange();
	const duration = durationRange(details.minPlayTime, details.maxPlayTime);

	return (
		<FactGroup title={t("game:facts.about")}>
			{details.yearPublished != null && details.yearPublished !== 0 && (
				<FactRow icon={Calendar} label={t("game:facts.year")}>
					{details.yearPublished}
				</FactRow>
			)}
			{players !== null && (
				<FactRow icon={Users} label={t("players")}>
					{players}
				</FactRow>
			)}
			{duration !== null && (
				<FactRow icon={Clock} label={t("duration")}>
					{duration}
				</FactRow>
			)}
			{details.minAge != null && details.minAge > 0 && (
				<FactRow icon={User} label={t("game:facts.min-age")}>
					{details.minAge}+
				</FactRow>
			)}
			{details.rating != null && details.rating > 0 && (
				<FactRow icon={Award} label={t("rating")}>
					{formatDecimal(details.rating, uiLanguage)} / 10
				</FactRow>
			)}
			{details.weight != null && details.weight > 0 && (
				<FactRow icon={BarChart} label={t("weight")}>
					{formatDecimal(details.weight, uiLanguage)} / 5
				</FactRow>
			)}
			{designers.length > 0 && (
				<FactRow icon={Pencil} label={t("game:facts.designers", { count: designers.length })}>
					<CreditNames names={designers} filter="designer" />
				</FactRow>
			)}
			{publishers.length > 0 && (
				<FactRow icon={Home} label={t("game:facts.publishers", { count: publishers.length })}>
					<CreditNames names={publishers} filter="publisher" />
				</FactRow>
			)}
		</FactGroup>
	);
};
