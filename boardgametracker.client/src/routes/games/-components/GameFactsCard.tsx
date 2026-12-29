import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import Archive from "@/assets/icons/archive.svg?react";
import Calendar from "@/assets/icons/calendar.svg?react";
import Coins from "@/assets/icons/coins.svg?react";
import Target from "@/assets/icons/target.svg?react";
import { BgtBadge } from "@/components/BgtBadge/BgtBadge";
import BgtButton from "@/components/BgtButton/BgtButton";
import { useStorageData } from "@/hooks/useStorage";
import type { Game, GamePrice } from "@/models";
import { toDisplay } from "@/utils/dateUtils";
import { formatPriceOrEmpty } from "@/utils/numberUtils";
import { canStore, placeKey, placeLabel, placeOf } from "@/utils/storage";
import { creditsOf } from "../-utils/credits";
import { FactGroup, FactRow } from "./FactRow";
import { GameAboutCard } from "./GameAboutCard";
import { LivePrice } from "./LivePrice";
import { PriceRefreshButton } from "./PriceRefreshButton";

interface Props {
	game: Game;
	currency: string;
	uiLanguage: string;
	dateFormat: string;
	price?: GamePrice;
	onRefreshPrice?: () => void;
	isRefreshingPrice?: boolean;
	onTrackPrice?: () => void;
}

export const GameFactsCard = (props: Props) => {
	const { game, currency, uiLanguage, dateFormat, price, onRefreshPrice, isRefreshingPrice, onTrackPrice } = props;
	const { t } = useTranslation(["common", "statistics", "game", "games"]);

	const { nodes, locations } = useStorageData();
	const place = placeOf(game);
	const storedElsewhere = game.expansions.filter((expansion) => placeOf(expansion) !== null).length;

	return (
		<div className="flex flex-col gap-3 xl:gap-6">
			<GameAboutCard details={game} {...creditsOf(game.people)} uiLanguage={uiLanguage} />
			<FactGroup title={t("game:facts.your-copy")}>
				{game.buyingPrice != null && (
					<FactRow icon={Coins} label={t("statistics:buy-price")}>
						{formatPriceOrEmpty(game.buyingPrice, currency, uiLanguage)}
					</FactRow>
				)}
				{!!game.changeDetectionWatchId && (
					<FactRow icon={Target} label={t("game:current-price.title")}>
						<LivePrice livePrice={price} currency={currency} uiLanguage={uiLanguage} />
						{price?.available && price.inStock != null && (
							<span className="text-xs font-normal text-white/70">
								{t(price.inStock ? "games:in-stock.yes" : "games:in-stock.no")}
							</span>
						)}
						{onRefreshPrice && <PriceRefreshButton onRefresh={onRefreshPrice} isRefreshing={!!isRefreshingPrice} />}
					</FactRow>
				)}
				{(place !== null || canStore(game.state) || storedElsewhere > 0) && (
					<FactRow icon={Archive} label={t("storage:title")}>
						<span className="flex min-w-0 flex-col items-end gap-1 text-right">
							{place ? (
								<Link
									to="/storage"
									search={{ at: placeKey(place) }}
									className="min-w-0 text-right text-primary-text underline-offset-4 hover:underline"
								>
									{placeLabel(place, nodes, locations, t)}
								</Link>
							) : (
								canStore(game.state) && <span className="font-normal text-white/50">{t("storage:place.none")}</span>
							)}
							{game.isLoaned && (
								<BgtBadge color="neutral" size="sm">
									{t("game:state.on-loan")}
								</BgtBadge>
							)}
							{storedElsewhere > 0 && (
								<span className="text-sm font-normal text-white/60">
									{t("game:storage.expansions-elsewhere", { count: storedElsewhere })}
								</span>
							)}
						</span>
					</FactRow>
				)}
				{!!game.additionDate && (
					<FactRow icon={Calendar} label={t(canStore(game.state) ? "statistics:in-collection" : "statistics:added")}>
						{toDisplay(game.additionDate, dateFormat, uiLanguage)}
					</FactRow>
				)}
				{onTrackPrice && (
					<div className="py-1">
						<BgtButton variant="text" size="1" onClick={onTrackPrice} className="pointer-coarse:min-h-11">
							<Target className="size-4" />
							{t("game:track-price.button")}
						</BgtButton>
					</div>
				)}
			</FactGroup>
		</div>
	);
};
