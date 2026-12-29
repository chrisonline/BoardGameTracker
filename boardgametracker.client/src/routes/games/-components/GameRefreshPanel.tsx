import { useTranslation } from "react-i18next";
import MagnifyingGlass from "@/assets/icons/magnifying-glass.svg?react";
import Refresh from "@/assets/icons/refresh.svg?react";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";
import BgtButton from "@/components/BgtButton/BgtButton";
import type { GameRefresh } from "../-hooks/useGameRefresh";
import { BggResultList } from "./BggResultList";

interface Props {
	refresh: GameRefresh;
	title: string;
	bggId: number | undefined;
	bggEnabled: boolean;
	claudeEnabled: boolean;
	disabled: boolean;
}

export const GameRefreshPanel = ({ refresh, title, bggId, bggEnabled, claudeEnabled, disabled }: Props) => {
	const { t } = useTranslation("game");
	const { sources, results, isBggBusy, isClaudeBusy } = refresh;
	const fetched = [sources?.bgg, sources?.claude].filter((source) => !!source);
	const search = title.trim().slice(0, 300);

	if (!bggEnabled && !claudeEnabled) return null;

	return (
		<fieldset className="flex flex-col gap-3 rounded-lg border border-white/10 p-3">
			<legend className="px-1 text-sm font-medium">{t("update.refresh.title")}</legend>
			<p className="text-sm text-cancel">{t("update.refresh.hint")}</p>
			<div className="flex flex-row flex-wrap gap-2">
				{bggEnabled && (
					<BgtButton
						type="button"
						variant="cancel"
						disabled={disabled || isBggBusy || (!bggId && !search)}
						onClick={() => (bggId ? refresh.loadBgg(bggId) : refresh.searchBgg(search))}
					>
						<Refresh className="size-5" />
						{t("update.refresh.bgg")}
					</BgtButton>
				)}
				{bggEnabled && !!bggId && (
					<BgtButton
						type="button"
						variant="cancel"
						disabled={disabled || isBggBusy || !search}
						onClick={() => refresh.searchBgg(search)}
					>
						<MagnifyingGlass className="size-5" />
						{t("update.refresh.bgg-other")}
					</BgtButton>
				)}
				{claudeEnabled && (
					<BgtButton
						type="button"
						variant="cancel"
						disabled={disabled || isClaudeBusy || !search}
						onClick={() => refresh.askClaude(search)}
					>
						<SparklesIcon className="size-5" />
						{t("update.refresh.claude")}
					</BgtButton>
				)}
			</div>
			{isBggBusy && (
				<p role="status" className="text-cancel">
					{t("new.search.searching")}
				</p>
			)}
			{isClaudeBusy && (
				<p role="status" className="text-cancel">
					{t("new.lookup.searching")}
				</p>
			)}
			{results && <BggResultList results={results} onSelect={refresh.select} disabled={disabled || isBggBusy} />}
			{fetched.length > 0 && !isBggBusy && !isClaudeBusy && fetched.every((source) => source.images.length === 0) && (
				<p role="status" className="text-cancel">
					{t("update.refresh.no-covers")}
				</p>
			)}
		</fieldset>
	);
};
