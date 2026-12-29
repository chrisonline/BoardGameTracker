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
import { BgtCheckboxList } from "@/components/BgtForm";
import type { ModalProps } from "@/models";
import { useExpansionSelectorModal } from "../-hooks/useExpansionSelectorModal";

interface Props extends ModalProps {
	gameId: number;
	selectedExpansions: number[];
	isLinked?: boolean;
	onUseClaude?: () => void;
}

export const ExpansionSelectorModal = (props: Props) => {
	const { open, close, gameId, selectedExpansions, isLinked = true, onUseClaude } = props;
	const { t } = useTranslation(["game", "common"]);
	const [selectedIds, setSelectedIds] = useState<number[]>(selectedExpansions);

	const { expansions, isLoading, isPending, saveExpansions } = useExpansionSelectorModal({ gameId, enabled: isLinked });

	const saveModal = async () => {
		await saveExpansions({ gameId, expansionBggIds: selectedIds });
		close();
	};

	return (
		<BgtDialog open={open} onClose={close}>
			<BgtDialogContent>
				<BgtDialogTitle>{t("expansions.title")}</BgtDialogTitle>
				<BgtDialogDescription>{t("expansions.description")}</BgtDialogDescription>
				<div className="my-4 max-h-[55vh] overflow-y-auto">
					{isLoading && <div>{t("common:loading-data")}</div>}
					{!isLoading && expansions.length === 0 && (
						<p className="text-cancel">{t(isLinked ? "expansions.all.empty" : "expansions.all.not-linked")}</p>
					)}
					<BgtCheckboxList
						items={expansions}
						selectedIds={selectedIds}
						onSelectionChange={(ids) => setSelectedIds(ids)}
						disabled={isLoading || isPending}
					/>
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
