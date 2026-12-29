import { useState } from "react";
import { useTranslation } from "react-i18next";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";
import BgtButton from "@/components/BgtButton/BgtButton";
import {
	BgtDialog,
	BgtDialogContent,
	BgtDialogDescription,
	BgtDialogFooter,
	BgtDialogTitle,
} from "@/components/BgtDialog";
import type { Expansion, ExpansionChoice, ExpansionLink, ModalProps } from "@/models";
import { ExpansionChecklist } from "../-components/ExpansionChecklist";
import { useExpansionSelectorModal } from "../-hooks/useExpansionSelectorModal";

interface Props extends ModalProps {
	gameId: number;
	gameTitle: string;
	owned: Expansion[];
	isLinked?: boolean;
	onUseClaude?: () => void;
}

export const ExpansionSelectorModal = (props: Props) => {
	const { open, close, gameId, gameTitle, owned, isLinked = true, onUseClaude } = props;
	const { t } = useTranslation(["game", "common"]);
	const [toggled, setToggled] = useState<ReadonlyMap<number, boolean>>(new Map());

	const { expansions, isLoading, isLoadingDetails, isPending, saveExpansions } = useExpansionSelectorModal({
		gameId,
		gameTitle,
		owned,
		enabled: isLinked,
	});

	const linkedIds = owned.flatMap((expansion) => (expansion.bggId === null ? [] : [expansion.bggId]));
	const isSelected = ({ id, manualId }: Pick<ExpansionLink, "id" | "manualId">) =>
		toggled.get(id) ?? (linkedIds.includes(id) || manualId !== undefined);

	const saveModal = async () => {
		const listed = new Set(expansions.map(({ id }) => id));
		const selected = expansions.filter(isSelected);
		const choices = selected.flatMap<ExpansionChoice>(({ id, value, original, manualId }) => {
			const current = owned.find((expansion) => expansion.bggId === id);
			const keepsTitle = value === original || (current !== undefined && current.title !== original);
			if (manualId !== undefined) return [{ bggId: id, title: null, expansionId: manualId }];
			return keepsTitle ? [] : [{ bggId: id, title: value.slice(0, 200), expansionId: null }];
		});
		await saveExpansions({
			gameId,
			expansionBggIds: [...linkedIds.filter((id) => !listed.has(id)), ...selected.map(({ id }) => id)],
			choices,
		});
		close();
	};

	return (
		<BgtDialog open={open} onClose={close}>
			<BgtDialogContent>
				<BgtDialogTitle>{t("expansions.title")}</BgtDialogTitle>
				<BgtDialogDescription>{t("expansions.all.description")}</BgtDialogDescription>
				<div className="my-4 flex flex-col gap-3">
					{isLoading && <div>{t("common:loading-data")}</div>}
					{isLoadingDetails && (
						<p role="status" className="text-sm text-cancel">
							{t("expansions.all.loading-details")}
						</p>
					)}
					{!isLoading && expansions.length === 0 && (
						<p className="text-cancel">{t(isLinked ? "expansions.all.empty" : "expansions.all.not-linked")}</p>
					)}
					{expansions.length > 0 && (
						<ExpansionChecklist
							items={expansions.map((expansion) => ({
								key: String(expansion.id),
								title: expansion.value,
								details: [
									expansion.yearPublished,
									expansion.original !== expansion.value && expansion.original,
									expansion.manualId !== undefined && t("expansions.all.will-link"),
								],
								searchNames: expansion.names,
								image: expansion.image ?? null,
								checked: isSelected(expansion),
							}))}
							onToggle={(key, checked) => setToggled((current) => new Map(current).set(Number(key), checked))}
							disabled={isPending}
						/>
					)}
				</div>
				{onUseClaude && (
					<BgtButton type="button" variant="cancel" onClick={onUseClaude} disabled={isPending}>
						<SparklesIcon className="size-5" />
						{t("expansions.all.use-claude")}
					</BgtButton>
				)}
				<BgtDialogFooter
					onCancel={close}
					confirmLabel={isLinked ? t("expansions.update") : undefined}
					onConfirm={saveModal}
					disabled={isLoading || isPending}
					cancelDisabled={isLoading || isPending}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
