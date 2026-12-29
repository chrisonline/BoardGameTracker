import type { AnyFieldApi } from "@tanstack/react-form";
import { noop } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import MagnifyingGlass from "@/assets/icons/magnifying-glass.svg?react";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtCard } from "@/components/BgtCard/BgtCard";
import { BgtInputField } from "@/components/BgtForm";
import { BgtPage } from "@/components/BgtLayout/BgtPage";
import { BgtPageContent } from "@/components/BgtLayout/BgtPageContent";
import BgtPageHeader from "@/components/BgtLayout/BgtPageHeader";
import { BgtSpinner } from "@/components/BgtLoadingSpinner/BgtSpinner";
import { useAppForm } from "@/hooks/form";
import type { Game } from "@/models";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";
import { RequireWrite } from "@/routes/-components/RequireWrite";
import { useBack } from "@/routes/-hooks/useBack";
import { getSettings } from "@/services/queries/settings";
import { handleFormSubmit } from "@/utils/formUtils";
import { zodValidator } from "@/utils/zodValidator";
import { BggExpansionForm } from "./-components/BggExpansionForm";
import { BggResultList } from "./-components/BggResultList";
import { ClaudeProgress } from "./-components/ClaudeProgress";
import { GameForm } from "./-components/GameForm";
import { useGameLookup } from "./-hooks/useGameLookup";
import { useGameSearch } from "./-hooks/useGameSearch";
import { useNewGame } from "./-hooks/useNewGame";

const LookupSchema = z.object({
	title: z.string().trim().min(1, { message: "game:new.manual.game-title.required" }).max(300),
});

export const Route = createFileRoute("/games/lookup")({
	component: WriteRouteComponent,
	loader: ({ context: { queryClient } }) => {
		queryClient.query(getSettings()).catch(noop);
	},
});

function RouteComponent() {
	const { t, i18n } = useTranslation(["game", "common"]);
	const navigate = useNavigate();
	const goBack = useBack("/games/add");

	const onSuccess = (game: Game) => {
		navigate({ to: `/games/${game.id}` });
		window.scrollTo(0, 0);
	};

	const { saveGame, isLoading, settings } = useNewGame({ onSuccess });
	const { lookup, isPending, startedAt, result } = useGameLookup();
	const { search, isSearching, results, loadDetails, isLoadingDetails, details } = useGameSearch();
	const [expansion, setExpansion] = useState<BggSearchResult>();

	const bggEnabled = settings?.bggStatus?.isConfigured ?? false;
	const claudeEnabled = settings?.gameLookupEnabled ?? false;
	const askClaude = (title: string) => lookup({ title, language: i18n.language });

	const form = useAppForm({
		defaultValues: { title: "" },
		onSubmit: ({ value }) => {
			const { title } = LookupSchema.parse(value);
			if (bggEnabled) {
				search(title);
			} else {
				askClaude(title);
			}
		},
	});

	const select = (choice: BggSearchResult) => {
		if (choice.isExpansion) {
			setExpansion(choice);
			return;
		}
		loadDetails({ bggId: choice.bggId, language: i18n.language });
		if (claudeEnabled) {
			askClaude(choice.matchedTitle ?? choice.title);
		}
	};

	if (settings && !bggEnabled && !claudeEnabled) {
		return <Navigate to="/games/add" replace />;
	}

	if (details || (result && !isLoadingDetails)) {
		return (
			<GameForm
				buttonText={t("new.save")}
				title={t("new.lookup.check-title")}
				hint={t(details ? "new.sources.check" : "new.lookup.check")}
				backTo="/games/add"
				onClick={saveGame}
				disabled={isLoading}
				sources={{ bgg: details, claude: result, claudePending: isPending }}
			/>
		);
	}

	const busy = isSearching || isLoadingDetails || isPending;

	return (
		<BgtPage>
			<BgtPageHeader backAction={goBack} backText={t("common:back")} header={t("new.title")} />
			<BgtPageContent className="items-center">
				<BgtCard className="w-full max-w-xl">
					{expansion ? (
						<BggExpansionForm expansion={expansion} onCancel={() => setExpansion(undefined)} />
					) : (
						<div className="flex flex-col gap-6">
							<p className="text-cancel">{t(bggEnabled ? "new.search.description" : "new.lookup.description")}</p>
							<form onSubmit={handleFormSubmit(form)} className="w-full flex flex-col gap-6">
								<form.Field name="title" validators={zodValidator(LookupSchema, "title")}>
									{(field: AnyFieldApi) => (
										<BgtInputField
											field={field}
											type="text"
											disabled={busy}
											label={t("new.manual.game-title.label")}
											placeholder={t(bggEnabled ? "new.search.placeholder" : "new.lookup.placeholder")}
										/>
									)}
								</form.Field>
								{busy &&
									(isPending && !isLoadingDetails ? (
										<ClaudeProgress startedAt={startedAt} />
									) : (
										<p role="status" className="flex items-center gap-2 text-cancel">
											<BgtSpinner className="size-4" />
											{t("new.search.searching")}
										</p>
									))}
								<div className="flex justify-between gap-3">
									<BgtButton variant="cancel" type="button" onClick={goBack}>
										{t("common:cancel")}
									</BgtButton>
									<BgtButton type="submit" variant="primary" disabled={busy || !settings} className="flex-1">
										<MagnifyingGlass className="size-5" />
										{t("new.search.button")}
									</BgtButton>
								</div>
							</form>
							{results && !isSearching && <BggResultList results={results} onSelect={select} disabled={busy} />}
							{bggEnabled && claudeEnabled && (
								<form.Subscribe selector={(state) => state.values.title.trim()}>
									{(title) => (
										<BgtButton
											type="button"
											variant="cancel"
											disabled={busy || !title}
											onClick={() => askClaude(title.slice(0, 300))}
										>
											<SparklesIcon className="size-5" />
											{t("new.search.only-claude")}
										</BgtButton>
									)}
								</form.Subscribe>
							)}
						</div>
					)}
				</BgtCard>
			</BgtPageContent>
		</BgtPage>
	);
}

function WriteRouteComponent() {
	return (
		<RequireWrite>
			<RouteComponent />
		</RequireWrite>
	);
}
