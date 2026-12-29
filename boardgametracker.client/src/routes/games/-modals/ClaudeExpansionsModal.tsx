import { useState } from "react";
import { useTranslation } from "react-i18next";
import BgtButton from "@/components/BgtButton/BgtButton";
import {
	BgtDialog,
	BgtDialogContent,
	BgtDialogDescription,
	BgtDialogFooter,
	BgtDialogTitle,
} from "@/components/BgtDialog";
import type { ExpansionChoice, Game, ModalProps } from "@/models";
import { ExpansionChecklist } from "../-components/ExpansionChecklist";
import { useClaudeExpansions } from "../-hooks/useClaudeExpansions";
import { useExpansionSelectorModal } from "../-hooks/useExpansionSelectorModal";
import { isSameExpansion } from "../-utils/expansionTitles";

interface Props extends ModalProps {
	game: Game;
	isLinked: boolean;
}

export const ClaudeExpansionsModal = ({ open, close, game, isLinked }: Props) => {
	const { t } = useTranslation(["game", "common"]);
	const [selected, setSelected] = useState<string[]>([]);
	const { expansions, isLoading, error, retry, addExpansions, isAdding } = useClaudeExpansions({
		gameId: game.id,
		gameTitle: game.title,
	});
	const bgg = useExpansionSelectorModal({
		gameId: game.id,
		gameTitle: game.title,
		owned: game.expansions,
		enabled: isLinked,
	});

	const findBgg = (title: string) =>
		bgg.expansions.find(({ value, names }) =>
			[value, ...names].some((name) => isSameExpansion(name, title, game.title)),
		);
	const linkedIds = game.expansions.flatMap(({ bggId }) => (bggId === null ? [] : [bggId]));

	const isOwned = (title: string) => {
		const match = findBgg(title);
		return (
			(match !== undefined && (linkedIds.includes(match.id) || match.manualId !== undefined)) ||
			game.expansions.some((expansion) => isSameExpansion(expansion.title, title, game.title))
		);
	};
	const chosen = (expansions ?? []).filter(({ title }) => selected.includes(title) && !isOwned(title));

	const toggle = (title: string, checked: boolean) => {
		setSelected((current) => (checked ? [...current, title] : current.filter((other) => other !== title)));
	};

	const save = async () => {
		const choices = chosen.flatMap<ExpansionChoice>(({ title, image }) => {
			const match = image ? undefined : findBgg(title);
			return match ? [{ bggId: match.id, title: title.slice(0, 200), expansionId: null }] : [];
		});
		const manual = chosen.filter(({ title, image }) => image || !findBgg(title));
		if (choices.length > 0) {
			await bgg.saveExpansions({
				gameId: game.id,
				expansionBggIds: [...new Set([...linkedIds, ...choices.map(({ bggId }) => bggId)])],
				choices,
			});
		}
		if (manual.length > 0) {
			await addExpansions(manual);
		}
		close();
	};

	return (
		<BgtDialog open={open} onClose={close}>
			<BgtDialogContent>
				<BgtDialogTitle>{t("expansions.title")}</BgtDialogTitle>
				<BgtDialogDescription>{t("expansions.all.description")}</BgtDialogDescription>
				<div className="my-4 flex flex-col gap-3">
					{isLoading && (
						<p role="status" className="text-cancel">
							{t("new.lookup.searching")}
						</p>
					)}
					{!isLoading && error && (
						<div className="flex flex-col items-start gap-3">
							<p role="alert">{error}</p>
							<BgtButton type="button" variant="cancel" onClick={retry}>
								{t("common:try-again")}
							</BgtButton>
						</div>
					)}
					{expansions?.length === 0 && <p className="text-cancel">{t("expansions.all.empty")}</p>}
					{!!expansions?.length && (
						<ExpansionChecklist
							items={expansions.map(({ title, yearPublished, image }) => {
								const owned = isOwned(title);
								return {
									key: title,
									title,
									details: [yearPublished, owned && t("expansions.all.owned")],
									image: image ? `data:image/webp;base64,${image}` : (findBgg(title)?.image ?? null),
									checked: owned || selected.includes(title),
									disabled: owned,
								};
							})}
							onToggle={toggle}
							disabled={isAdding || bgg.isPending}
						/>
					)}
				</div>
				<BgtDialogFooter
					onCancel={close}
					confirmLabel={t("expansions.all.add", { count: chosen.length })}
					onConfirm={save}
					disabled={chosen.length === 0 || bgg.isLoading || bgg.isLoadingDetails}
					loading={isAdding || bgg.isPending}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
