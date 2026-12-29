import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import List from "@/assets/icons/list.svg?react";
import Package from "@/assets/icons/package.svg?react";
import SquareOutIcon from "@/assets/icons/square-out.svg?react";
import { BgtBadge } from "@/components/BgtBadge/BgtBadge";
import BgtButton, { buttonVariants } from "@/components/BgtButton/BgtButton";
import { useCategories } from "@/hooks/useCategories";
import type { Game } from "@/models";
import { GameDescription } from "./GameDescription";
import { RulebookChatButton } from "./RulebookChatButton";

interface Props {
	game: Game;
	manualCount: number;
	ragEnabled: boolean;
	onOpenManuals: () => void;
	onOpenExpansions: () => void;
}

export const GameStaticSection = (props: Props) => {
	const { game, manualCount, ragEnabled, onOpenManuals, onOpenExpansions } = props;
	const { t } = useTranslation(["game", "games"]);
	const navigate = useNavigate();
	const { categoryName } = useCategories();

	return (
		<div className="flex flex-col gap-2">
			{game.categories.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{game.categories.map((cat) => (
						<BgtBadge
							key={cat.id}
							color="primary"
							variant="soft"
							onClick={() =>
								navigate({
									to: "/games",
									search: () => ({ category: cat.name }),
								})
							}
						>
							{categoryName(cat.name)}
						</BgtBadge>
					))}
				</div>
			)}
			<GameDescription description={game.description} />
			<div className="flex flex-wrap gap-2">
				{game.bggId !== null && (
					<a
						href={`https://boardgamegeek.com/boardgame/${game.bggId}`}
						target="_blank"
						rel="noopener noreferrer"
						className={buttonVariants({ variant: "secondary", size: "1", className: "pointer-coarse:min-h-11" })}
					>
						<SquareOutIcon className="size-4" />
						{t("games:columns.bgg")}
					</a>
				)}
				<BgtButton
					variant="secondary"
					size="1"
					onClick={onOpenManuals}
					aria-label={`${t("manuals.title")} (${manualCount})`}
					className="pointer-coarse:min-h-11"
				>
					<List className="size-4" />
					{t("manuals.title")}
					<span className="tabular-nums text-white/70">{manualCount}</span>
				</BgtButton>
				{ragEnabled && <RulebookChatButton gameId={game.id} disabled={manualCount === 0} />}
				<BgtButton
					variant="secondary"
					size="1"
					onClick={onOpenExpansions}
					aria-label={`${t("expansions.title")} (${game.expansions.length})`}
					className="pointer-coarse:min-h-11"
				>
					<Package className="size-4" />
					{t("expansions.title")}
					<span className="tabular-nums text-white/70">{game.expansions.length}</span>
				</BgtButton>
			</div>
		</div>
	);
};
