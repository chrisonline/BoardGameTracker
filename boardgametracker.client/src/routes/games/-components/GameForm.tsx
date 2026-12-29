import type { AnyFieldApi } from "@tanstack/react-form";
import { noop } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtCard } from "@/components/BgtCard/BgtCard";
import { BgtFormActionBar, BgtImageSelector, BgtSwitch, BgtTextArea } from "@/components/BgtForm";
import { BgtPage } from "@/components/BgtLayout/BgtPage";
import { BgtPageContent } from "@/components/BgtLayout/BgtPageContent";
import BgtPageHeader from "@/components/BgtLayout/BgtPageHeader";
import { useAppForm } from "@/hooks/form";
import { useStorageActions } from "@/hooks/useStorage";
import { type Game, type GamePrice, StorageItemType } from "@/models";
import { type CreateGame, CreateGameSchema } from "@/models/Games/CreateGame";
import { GameState } from "@/models/Games/GameState";
import { toInputDate } from "@/utils/dateUtils";
import { handleFormSubmit } from "@/utils/formUtils";
import { LANGUAGE_NONE } from "@/utils/languageUtils";
import { canStore, placeKey, placeOf, type StoragePlace } from "@/utils/storage";
import { zodValidator } from "@/utils/zodValidator";
import { useBack } from "../../-hooks/useBack";
import { useGameForm } from "../-hooks/useGameForm";
import { useGameRefresh } from "../-hooks/useGameRefresh";
import { useImageUpload } from "../-hooks/useImageUpload";
import { toCoverFiles } from "../-utils/coverFiles";
import { creditsOf } from "../-utils/credits";
import { gameFormOpts } from "../-utils/gameFormOpts";
import type { GameSources } from "../-utils/gameSources";
import { joinNames } from "../-utils/names";
import { CoverBackgroundSwitch } from "./CoverBackgroundSwitch";
import { CoverPicker } from "./CoverPicker";
import { GameFormBasicFields } from "./GameFormBasicFields";
import { GameFormCoopFields } from "./GameFormCoopFields";
import { GameFormLinkFields } from "./GameFormLinkFields";
import { GameFormPlayerFields } from "./GameFormPlayerFields";
import { GameFormTimeFields } from "./GameFormTimeFields";
import { GameFormUpdateFields } from "./GameFormUpdateFields";
import { GameRefreshPanel } from "./GameRefreshPanel";
import { GameSourcePicker } from "./GameSourcePicker";

interface Props {
	onClick: (data: CreateGame) => Promise<Game>;
	buttonText: string;
	disabled: boolean;
	game?: Game;
	sources?: GameSources;
	hint?: string;
	livePrice?: GamePrice;
	title: string;
	backTo: string;
}

export const GameForm = (props: Props) => {
	const { onClick, buttonText, disabled, game, hint, livePrice, title, backTo } = props;
	const { settings } = useGameForm();
	const { t } = useTranslation(["game", "common"]);
	const goBack = useBack(backTo);
	const current = useMemo(() => game && { ...game, ...creditsOf(game.people) }, [game]);
	const refresh = useGameRefresh(current);
	const sources = game ? refresh.sources : props.sources;
	const bgg = sources?.bgg;
	const claude = sources?.claude;
	const bggCovers = useMemo(() => toCoverFiles(bgg?.images ?? [], "bgg"), [bgg]);
	const claudeCovers = useMemo(() => toCoverFiles(claude?.images ?? [], "claude"), [claude]);
	const { original, poster, setPoster, uploadPoster, restore, background } = useImageUpload(
		game?.image,
		bggCovers[0] ?? claudeCovers[0],
	);
	const [restoreCount, setRestoreCount] = useState(0);
	const coverCount = bggCovers.length + claudeCovers.length;
	const prefill = bgg ?? claude;
	const details = current ?? prefill;

	useEffect(() => {
		if (!game && bggCovers.length === 0 && claudeCovers.length > 0) {
			setPoster(claudeCovers[0]);
		}
	}, [game, bggCovers, claudeCovers, setPoster]);

	const { assignStorage } = useStorageActions();
	const currentPlace = game ? placeOf(game) : null;
	const keyOf = (place: StoragePlace | null) => (place ? placeKey(place) : "");

	const form = useAppForm({
		...gameFormOpts,
		defaultValues: {
			id: game?.id ?? undefined,
			title: details?.title ?? "",
			importBggDetails: false,
			hasScoring: game?.hasScoring ?? true,
			hasCoopMode: game?.hasCoopMode ?? false,
			coopByDefault: game?.coopByDefault ?? false,
			description: details?.description ?? "",
			designers: joinNames(details?.designers ?? []),
			publishers: joinNames(details?.publishers ?? []),
			state: game?.state ?? GameState.Owned,
			yearPublished: details?.yearPublished ?? undefined,
			maxPlayers: details?.maxPlayers ?? undefined,
			minPlayers: details?.minPlayers ?? undefined,
			maxPlayTime: details?.maxPlayTime ?? undefined,
			minPlayTime: details?.minPlayTime ?? undefined,
			minAge: details?.minAge ?? undefined,
			bggId: details?.bggId ?? undefined,
			buyingPrice: game?.buyingPrice ?? undefined,
			additionDate: toInputDate(game?.additionDate ?? undefined, true),
			image: game?.image ?? null,
			changeDetectionWatchId: game?.changeDetectionWatchId ?? "",
			language: game?.language ?? LANGUAGE_NONE,
			rating: details?.rating ?? undefined,
			weight: details?.weight ?? undefined,
			soldPrice: game?.soldPrice ?? undefined,
			storage: currentPlace,
		},
		onSubmit: async ({ value }) => {
			const validatedData = CreateGameSchema.parse({
				...value,
				coopByDefault: value.hasCoopMode && value.coopByDefault,
				importBggDetails: (!game || value.importBggDetails) && !!bgg && value.bggId === bgg.bggId,
			});
			validatedData.image = await uploadPoster();
			const saved = await onClick(validatedData);
			const place = canStore(validatedData.state) ? value.storage : null;
			if (keyOf(place) === keyOf(currentPlace)) return;
			await assignStorage({
				items: [{ type: StorageItemType.Game, id: saved.id }],
				locationId: place?.locationId ?? null,
				storageLocationId: place?.storageLocationId ?? null,
			}).catch(noop);
		},
	});

	return (
		<BgtPage>
			<BgtPageHeader backAction={goBack} backText={t("common:back")} header={title} />
			<BgtPageContent className="items-center">
				<BgtCard className="w-full max-w-4xl">
					{hint && <p className="text-cancel mb-4">{hint}</p>}
					<form onSubmit={handleFormSubmit(form)} className="w-full">
						<div className="flex flex-col gap-4 w-full">
							<div className="flex flex-row gap-3">
								<div className="flex-none">
									<BgtImageSelector
										key={restoreCount}
										image={poster}
										setImage={setPoster}
										defaultImage={game?.image}
										title={game?.title}
									/>
								</div>
								<div className="grow">
									<GameFormBasicFields form={form} disabled={disabled} />
								</div>
							</div>

							{game && (
								<form.Subscribe selector={(state) => [state.values.title, state.values.bggId] as const}>
									{([currentTitle, bggId]) => (
										<GameRefreshPanel
											refresh={refresh}
											title={currentTitle}
											bggId={bggId}
											bggEnabled={settings?.bggStatus?.isConfigured ?? false}
											claudeEnabled={settings?.gameLookupEnabled ?? false}
											hasCover={poster !== null && !!(poster || game.image)}
											disabled={disabled}
										/>
									)}
								</form.Subscribe>
							)}

							{coverCount > (game ? 0 : 1) && (
								<>
									<CoverPicker
										label={t("new.sources.covers-bgg")}
										covers={bggCovers}
										selected={original}
										onSelect={setPoster}
										disabled={disabled}
									/>
									<CoverPicker
										label={t("new.sources.covers-claude")}
										covers={claudeCovers}
										selected={original}
										onSelect={setPoster}
										disabled={disabled}
									/>
								</>
							)}
							{restore && (
								<BgtButton
									type="button"
									variant="cancel"
									className="self-start"
									disabled={disabled}
									onClick={() => {
										restore();
										setRestoreCount((count) => count + 1);
									}}
								>
									{t("update.refresh.restore-cover")}
								</BgtButton>
							)}
							{background && <CoverBackgroundSwitch background={background} disabled={disabled} />}

							{sources && <GameSourcePicker form={form} disabled={disabled} sources={sources} />}

							<div className="grid grid-cols-1 lg:grid-cols-2 gap-x-4 gap-y-3">
								<GameFormPlayerFields
									form={form}
									disabled={disabled}
									currency={settings?.currency}
									livePrice={livePrice}
								/>
								<GameFormTimeFields form={form} disabled={disabled} />
								<GameFormUpdateFields form={form} disabled={disabled} currency={settings?.currency} />
								<div className="lg:col-span-2">
									<form.Field name="description" validators={zodValidator(CreateGameSchema, "description")}>
										{(field: AnyFieldApi) => (
											<BgtTextArea field={field} label={t("new.manual.description.label")} disabled={disabled} />
										)}
									</form.Field>
								</div>
								<GameFormLinkFields
									form={form}
									disabled={disabled}
									defaultOpen={Boolean(game?.bggId || game?.changeDetectionWatchId)}
								/>
							</div>

							<div className="flex flex-col gap-3 pt-3">
								<form.Field name="hasScoring" validators={zodValidator(CreateGameSchema, "hasScoring")}>
									{(field: AnyFieldApi) => <BgtSwitch field={field} label={t("scoring.label")} disabled={disabled} />}
								</form.Field>
								<GameFormCoopFields form={form} disabled={disabled} />
							</div>

							<BgtFormActionBar className="md:mt-2">
								<div className="flex flex-row gap-2">
									<BgtButton variant="cancel" type="button" className="flex-none" onClick={goBack} disabled={disabled}>
										{t("common:cancel")}
									</BgtButton>
									<BgtButton
										type="submit"
										className="flex-1"
										variant="primary"
										disabled={disabled || background?.isPending}
									>
										{buttonText}
									</BgtButton>
								</div>
							</BgtFormActionBar>
						</div>
					</form>
				</BgtCard>
			</BgtPageContent>
		</BgtPage>
	);
};
