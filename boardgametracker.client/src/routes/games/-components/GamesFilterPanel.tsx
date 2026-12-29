import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { BgtDialog, BgtDialogContent, BgtDialogFooter, BgtDialogTitle } from "@/components/BgtDialog";
import { GamesFilters } from "./GamesFilters";

interface Props extends ComponentProps<typeof GamesFilters> {
	open: boolean;
	resultLabel: string;
	canClear: boolean;
	onClear: () => void;
	onClose: () => void;
}

export const GamesFilterPanel = ({ open, resultLabel, canClear, onClear, onClose, ...filters }: Props) => {
	const { t } = useTranslation("games");

	return (
		<BgtDialog open={open} onClose={onClose}>
			<BgtDialogContent size="side" aria-describedby={undefined}>
				<BgtDialogTitle>{t("filters.title")}</BgtDialogTitle>
				<GamesFilters {...filters} />
				<BgtDialogFooter
					className="sticky -bottom-6 z-10 -mx-6 -mb-6 mt-auto border-t border-card-border bg-dialog px-6 pb-6 pt-4"
					cancelLabel={t("filters.clear")}
					cancelDisabled={!canClear}
					onCancel={onClear}
					confirmLabel={t("filters.show-results", { items: resultLabel })}
					onConfirm={onClose}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
