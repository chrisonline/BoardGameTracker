import type { AnyFieldApi } from "@tanstack/react-form";
import { noop } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtCard } from "@/components/BgtCard/BgtCard";
import { BgtInputField } from "@/components/BgtForm";
import { BgtPage } from "@/components/BgtLayout/BgtPage";
import { BgtPageContent } from "@/components/BgtLayout/BgtPageContent";
import BgtPageHeader from "@/components/BgtLayout/BgtPageHeader";
import { useAppForm } from "@/hooks/form";
import type { Game } from "@/models";
import { RequireWrite } from "@/routes/-components/RequireWrite";
import { useBack } from "@/routes/-hooks/useBack";
import { getSettings } from "@/services/queries/settings";
import { handleFormSubmit } from "@/utils/formUtils";
import { zodValidator } from "@/utils/zodValidator";
import { GameForm } from "./-components/GameForm";
import { useGameLookup } from "./-hooks/useGameLookup";
import { useNewGame } from "./-hooks/useNewGame";
import { toCoverFiles } from "./-utils/coverFiles";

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
	const { lookup, isPending, result } = useGameLookup();
	const covers = useMemo(() => toCoverFiles(result?.images ?? []), [result]);

	const form = useAppForm({
		defaultValues: { title: "" },
		onSubmit: ({ value }) => {
			lookup({ title: LookupSchema.parse(value).title, language: i18n.language });
		},
	});

	if (settings && !settings.gameLookupEnabled) {
		return <Navigate to="/games/add" replace />;
	}

	if (result) {
		return (
			<GameForm
				buttonText={t("new.save")}
				title={t("new.lookup.check-title")}
				hint={t("new.lookup.check")}
				backTo="/games/add"
				onClick={saveGame}
				disabled={isLoading}
				prefill={result}
				covers={covers}
			/>
		);
	}

	return (
		<BgtPage>
			<BgtPageHeader backAction={goBack} backText={t("common:back")} header={t("new.title")} />
			<BgtPageContent className="items-center">
				<BgtCard className="w-full max-w-xl">
					<p className="text-cancel mb-4">{t("new.lookup.description")}</p>
					<form onSubmit={handleFormSubmit(form)} className="w-full flex flex-col gap-6">
						<form.Field name="title" validators={zodValidator(LookupSchema, "title")}>
							{(field: AnyFieldApi) => (
								<BgtInputField
									field={field}
									type="text"
									disabled={isPending}
									label={t("new.manual.game-title.label")}
									placeholder={t("new.lookup.placeholder")}
								/>
							)}
						</form.Field>
						{isPending && (
							<p role="status" className="text-cancel">
								{t("new.lookup.searching")}
							</p>
						)}
						<div className="flex justify-between gap-3">
							<BgtButton variant="cancel" type="button" onClick={goBack}>
								{t("common:cancel")}
							</BgtButton>
							<BgtButton type="submit" variant="primary" disabled={isPending} className="flex-1">
								<SparklesIcon className="size-5" />
								{t("new.lookup.search")}
							</BgtButton>
						</div>
					</form>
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
