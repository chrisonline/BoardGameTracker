import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BgtAvatar } from "@/components/BgtAvatar/BgtAvatar";
import BgtButton from "@/components/BgtButton/BgtButton";
import {
	BgtDialog,
	BgtDialogContent,
	BgtDialogDescription,
	BgtDialogFooter,
	BgtDialogTitle,
} from "@/components/BgtDialog";
import { BgtSimpleCheckbox } from "@/components/BgtForm";
import type { Game, ModalProps } from "@/models";
import { useClaudeExpansions } from "../-hooks/useClaudeExpansions";
import { isSameExpansion } from "../-utils/expansionTitles";

interface Props extends ModalProps {
	game: Game;
}

export const ClaudeExpansionsModal = ({ open, close, game }: Props) => {
	const { t } = useTranslation(["game", "common"]);
	const [selected, setSelected] = useState<string[]>([]);
	const { expansions, isLoading, error, retry, addExpansions, isAdding } = useClaudeExpansions({
		gameId: game.id,
		gameTitle: game.title,
	});

	const isOwned = (title: string) =>
		game.expansions.some((expansion) => isSameExpansion(expansion.title, title, game.title));
	const chosen = (expansions ?? []).filter(({ title }) => selected.includes(title) && !isOwned(title));

	const toggle = (title: string, checked: boolean) => {
		setSelected((current) => (checked ? [...current, title] : current.filter((other) => other !== title)));
	};

	const save = async () => {
		await addExpansions(chosen);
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
						<ul className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto">
							{expansions.map(({ title, yearPublished, image }, index) => {
								const owned = isOwned(title);
								return (
									<li key={title} className="flex items-center gap-3">
										<BgtAvatar image={image ? `data:image/webp;base64,${image}` : null} title={title} size="large" />
										<BgtSimpleCheckbox
											id={`claude-expansion-${index}`}
											label={[title, yearPublished, owned && t("expansions.all.owned")].filter(Boolean).join(" · ")}
											checked={owned || selected.includes(title)}
											onCheckedChange={(checked) => toggle(title, checked)}
											disabled={owned || isAdding}
										/>
									</li>
								);
							})}
						</ul>
					)}
				</div>
				<BgtDialogFooter
					onCancel={close}
					confirmLabel={t("expansions.all.add", { count: chosen.length })}
					onConfirm={save}
					disabled={chosen.length === 0}
					loading={isAdding}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
