import { useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import BgtButton from "@/components/BgtButton/BgtButton";
import {
	BgtDialog,
	BgtDialogContent,
	BgtDialogDescription,
	BgtDialogFooter,
	BgtDialogTitle,
} from "@/components/BgtDialog";
import { BgtImageSelector, BgtSimpleInputField } from "@/components/BgtForm";
import { useQueryInvalidator } from "@/hooks/useQueryInvalidator";
import type { Expansion } from "@/models";
import { useToasts } from "@/routes/-hooks/useToasts";
import { updateExpansionDetailsCall } from "@/services/gameService";
import { apiErrorMessage } from "@/utils/errorUtils";
import { CoverBackgroundSwitch } from "../-components/CoverBackgroundSwitch";
import { CoverPicker } from "../-components/CoverPicker";
import { GameRefreshPanel } from "../-components/GameRefreshPanel";
import { useGameRefresh } from "../-hooks/useGameRefresh";
import { useImageUpload } from "../-hooks/useImageUpload";
import { toCoverFiles } from "../-utils/coverFiles";

interface Props {
	gameId: number;
	expansion: Expansion;
	gameTitle: string;
	bggEnabled: boolean;
	claudeEnabled: boolean;
	close: () => void;
}

export const ExpansionEditModal = ({ gameId, expansion, gameTitle, bggEnabled, claudeEnabled, close }: Props) => {
	const { t } = useTranslation(["game", "common"]);
	const { errorToast } = useToasts();
	const invalidator = useQueryInvalidator();
	const [title, setTitle] = useState(expansion.title);
	const [restoreCount, setRestoreCount] = useState(0);
	const refresh = useGameRefresh(undefined, gameTitle);
	const { bgg, claude } = refresh.sources;
	const bggCovers = useMemo(() => toCoverFiles(bgg?.images ?? [], "bgg"), [bgg]);
	const claudeCovers = useMemo(() => toCoverFiles(claude?.images ?? [], "claude"), [claude]);
	const { original, poster, setPoster, uploadPoster, restore, background } = useImageUpload(expansion.image);
	const otherTitles = [...new Set([bgg?.title, claude?.title])].filter((other) => !!other && other !== title.trim());

	const saveMutation = useMutation({
		mutationFn: async () =>
			updateExpansionDetailsCall(gameId, expansion.id, title.trim(), (await uploadPoster()) || null),
		onSuccess: async () => {
			await invalidator.invalidateGame(gameId);
			close();
		},
		onError: (error) => errorToast(apiErrorMessage(error, "game:notifications.expansion-update-failed")),
	});
	const saving = saveMutation.isPending;

	return (
		<BgtDialog open onClose={close}>
			<BgtDialogContent>
				<BgtDialogTitle>{t("expansions.edit.title")}</BgtDialogTitle>
				<BgtDialogDescription>{t("expansions.edit.description")}</BgtDialogDescription>
				<div className="my-4 flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
					<div className="flex flex-row gap-3">
						<div className="flex-none">
							<BgtImageSelector
								key={restoreCount}
								image={poster}
								setImage={setPoster}
								defaultImage={expansion.image}
								title={expansion.title}
							/>
						</div>
						<div className="flex min-w-0 grow flex-col items-start gap-2">
							<BgtSimpleInputField
								type="text"
								value={title}
								ariaLabel={t("expansions.manual.placeholder")}
								onChange={(event) => setTitle(event.target.value.slice(0, 200))}
								disabled={saving}
							/>
							{otherTitles.map((other) => (
								<button
									key={other}
									type="button"
									className="cursor-pointer text-left text-sm text-primary hover:underline"
									disabled={saving}
									onClick={() => setTitle((other ?? "").slice(0, 200))}
								>
									{t("expansions.edit.use-title", { title: other })}
								</button>
							))}
						</div>
					</div>
					<GameRefreshPanel
						refresh={refresh}
						title={title}
						bggId={expansion.bggId ?? undefined}
						bggEnabled={bggEnabled}
						claudeEnabled={claudeEnabled}
						disabled={saving}
					/>
					<CoverPicker
						label={t("new.sources.covers-bgg")}
						covers={bggCovers}
						selected={original}
						onSelect={setPoster}
						disabled={saving}
					/>
					<CoverPicker
						label={t("new.sources.covers-claude")}
						covers={claudeCovers}
						selected={original}
						onSelect={setPoster}
						disabled={saving}
					/>
					{restore && (
						<BgtButton
							type="button"
							variant="cancel"
							className="self-start"
							disabled={saving}
							onClick={() => {
								restore();
								setRestoreCount((count) => count + 1);
							}}
						>
							{t("update.refresh.restore-cover")}
						</BgtButton>
					)}
					{background && <CoverBackgroundSwitch background={background} disabled={saving} />}
				</div>
				<BgtDialogFooter
					onCancel={close}
					confirmLabel={t("update.save")}
					onConfirm={() => saveMutation.mutate()}
					disabled={!title.trim() || background?.isPending}
					loading={saving}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
