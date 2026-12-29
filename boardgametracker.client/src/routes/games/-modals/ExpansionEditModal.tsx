import type { AnyFieldApi } from "@tanstack/react-form";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import BgtButton from "@/components/BgtButton/BgtButton";
import {
	BgtDialog,
	BgtDialogContent,
	BgtDialogDescription,
	BgtDialogFooter,
	BgtDialogTitle,
} from "@/components/BgtDialog";
import { BgtImageSelector, BgtTextArea } from "@/components/BgtForm";
import { useAppForm } from "@/hooks/form";
import { useQueryInvalidator } from "@/hooks/useQueryInvalidator";
import { CreateGameSchema, type Expansion } from "@/models";
import type { GameLookup } from "@/models/Games/GameLookup";
import { useToasts } from "@/routes/-hooks/useToasts";
import { updateExpansionDetailsCall } from "@/services/gameService";
import { apiErrorMessage } from "@/utils/errorUtils";
import { handleFormSubmit } from "@/utils/formUtils";
import { zodValidator } from "@/utils/zodValidator";
import { CoverBackgroundSwitch } from "../-components/CoverBackgroundSwitch";
import { CoverPicker } from "../-components/CoverPicker";
import { GameFormBasicFields } from "../-components/GameFormBasicFields";
import { GameFormFactFields } from "../-components/GameFormFactFields";
import { GameFormTimeFields } from "../-components/GameFormTimeFields";
import { GameRefreshPanel } from "../-components/GameRefreshPanel";
import { GameSourcePicker } from "../-components/GameSourcePicker";
import { useGameRefresh } from "../-hooks/useGameRefresh";
import { useImageUpload } from "../-hooks/useImageUpload";
import { toCoverFiles } from "../-utils/coverFiles";
import { gameFormOpts } from "../-utils/gameFormOpts";
import { joinNames } from "../-utils/names";

const ExpansionSchema = CreateGameSchema.pick({
	title: true,
	bggId: true,
	description: true,
	yearPublished: true,
	minPlayers: true,
	maxPlayers: true,
	minPlayTime: true,
	maxPlayTime: true,
	minAge: true,
	rating: true,
	weight: true,
	designers: true,
	publishers: true,
});

interface Review {
	step: number;
	total: number;
	claude?: GameLookup;
}

interface Props {
	gameId: number;
	expansion: Expansion;
	gameTitle: string;
	bggEnabled: boolean;
	claudeEnabled: boolean;
	review?: Review;
	onDone?: () => void;
	close: () => void;
}

export const ExpansionEditModal = (props: Props) => {
	const { gameId, expansion, gameTitle, bggEnabled, claudeEnabled, review, close, onDone = close } = props;
	const { t } = useTranslation(["game", "common"]);
	const { errorToast } = useToasts();
	const invalidator = useQueryInvalidator();
	const formId = useId();
	const [restoreCount, setRestoreCount] = useState(0);
	const refresh = useGameRefresh(expansion, { baseGame: gameTitle, claude: review?.claude });
	const { bgg, claude } = refresh.sources;
	const bggCovers = useMemo(() => toCoverFiles(bgg?.images ?? [], "bgg"), [bgg]);
	const claudeCovers = useMemo(() => toCoverFiles(claude?.images ?? [], "claude"), [claude]);
	const { original, poster, setPoster, uploadPoster, restore, background } = useImageUpload(expansion.image);

	const { loadBgg } = refresh;
	const bggToLoad = review && bggEnabled ? expansion.bggId : null;
	const loadedBgg = useRef(false);
	useEffect(() => {
		if (bggToLoad === null || loadedBgg.current) return;
		loadedBgg.current = true;
		loadBgg(bggToLoad);
	}, [bggToLoad, loadBgg]);

	const form = useAppForm({
		...gameFormOpts,
		defaultValues: {
			...gameFormOpts.defaultValues,
			title: expansion.title,
			description: expansion.description ?? "",
			designers: joinNames(expansion.designers),
			publishers: joinNames(expansion.publishers),
			yearPublished: expansion.yearPublished ?? undefined,
			minPlayers: expansion.minPlayers ?? undefined,
			maxPlayers: expansion.maxPlayers ?? undefined,
			minPlayTime: expansion.minPlayTime ?? undefined,
			maxPlayTime: expansion.maxPlayTime ?? undefined,
			minAge: expansion.minAge ?? undefined,
			bggId: expansion.bggId ?? undefined,
			rating: expansion.rating ?? undefined,
			weight: expansion.weight ?? undefined,
		},
		onSubmit: async ({ value }) => {
			const { title, description, designers, publishers, ...details } = ExpansionSchema.parse(value);
			try {
				await updateExpansionDetailsCall(gameId, expansion.id, {
					...details,
					designers: designers ?? [],
					publishers: publishers ?? [],
					title: title.trim().slice(0, 200),
					description: description || null,
					image: (await uploadPoster()) || null,
				});
				await invalidator.invalidateGame(gameId);
				onDone();
			} catch (error) {
				errorToast(apiErrorMessage(error, "game:notifications.expansion-update-failed"));
			}
		},
	});

	return (
		<form.Subscribe selector={(state) => state.isSubmitting}>
			{(saving) => (
				<BgtDialog open onClose={close}>
					<BgtDialogContent size="wide">
						<BgtDialogTitle>
							{review
								? `${t("expansions.review.title", { step: review.step, total: review.total })}: ${expansion.title}`
								: t("expansions.edit.title")}
						</BgtDialogTitle>
						<BgtDialogDescription>
							{t(review ? "expansions.review.description" : "expansions.edit.description")}
						</BgtDialogDescription>
						<form
							id={formId}
							onSubmit={handleFormSubmit(form)}
							className="my-4 flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1"
						>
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
								<div className="min-w-0 grow">
									<GameFormBasicFields form={form} disabled={saving} />
								</div>
							</div>
							<GameSourcePicker form={form} disabled={saving} sources={refresh.sources} />
							<form.Subscribe selector={(state) => [state.values.title, state.values.bggId] as const}>
								{([title, bggId]) => (
									<GameRefreshPanel
										refresh={refresh}
										title={title}
										bggId={bggId}
										bggEnabled={bggEnabled}
										claudeEnabled={claudeEnabled}
										hasCover={poster !== null && !!(poster || expansion.image)}
										disabled={saving}
									/>
								)}
							</form.Subscribe>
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
							<div className="grid grid-cols-1 gap-x-4 gap-y-3 lg:grid-cols-2">
								<GameFormFactFields form={form} disabled={saving} />
								<GameFormTimeFields form={form} disabled={saving} />
								<div className="lg:col-span-2">
									<form.Field name="description" validators={zodValidator(CreateGameSchema, "description")}>
										{(field: AnyFieldApi) => (
											<BgtTextArea field={field} label={t("new.manual.description.label")} disabled={saving} />
										)}
									</form.Field>
								</div>
							</div>
						</form>
						<BgtDialogFooter
							onCancel={onDone}
							cancelLabel={review && t("expansions.review.skip")}
							confirmLabel={review ? t("expansions.review.apply") : t("update.save")}
							confirmType="submit"
							form={formId}
							disabled={background?.isPending}
							loading={saving}
						/>
					</BgtDialogContent>
				</BgtDialog>
			)}
		</form.Subscribe>
	);
};
