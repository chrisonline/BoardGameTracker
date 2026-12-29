import { noop, useQueries } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import AlertTriangle from "@/assets/icons/alert-triangle.svg?react";
import PackageIcon from "@/assets/icons/package.svg?react";
import SquareOutIcon from "@/assets/icons/square-out.svg?react";
import { BgtBadge } from "@/components/BgtBadge/BgtBadge";
import { buttonVariants } from "@/components/BgtButton/BgtButton";
import { BgtDetailLayout } from "@/components/BgtLayout/BgtDetailLayout";
import { BgtEmptyPage } from "@/components/BgtLayout/BgtEmptyPage";
import { BgtPage } from "@/components/BgtLayout/BgtPage";
import { BgtPageContent } from "@/components/BgtLayout/BgtPageContent";
import BgtPageHeader from "@/components/BgtLayout/BgtPageHeader";
import { usePermissions } from "@/hooks/usePermissions";
import { useQueryInvalidator } from "@/hooks/useQueryInvalidator";
import { isApiError } from "@/models";
import { deleteExpansionCall } from "@/services/gameService";
import { getGame, getGameSessions } from "@/services/queries/games";
import { getSettings } from "@/services/queries/settings";
import { gameExpansionParamSchema } from "@/utils/routeSchemas";
import { BgtPoster } from "../-components/BgtPoster";
import { useBack } from "../-hooks/useBack";
import { useToasts } from "../-hooks/useToasts";
import { BgtDeleteModal } from "../-modals/BgtDeleteModal";
import { ExpansionCopyCard } from "./-components/ExpansionCopyCard";
import { GameAboutCard } from "./-components/GameAboutCard";
import { GameDescription } from "./-components/GameDescription";
import { GameHeader } from "./-components/GameHeader";
import { RecentSessionsCard } from "./-components/RecentSessionsCard";
import { ExpansionEditModal } from "./-modals/ExpansionEditModal";

const RECENT_SESSIONS = 5;

export const Route = createFileRoute("/games/$gameId_/expansions/$expansionId")({
	component: RouteComponent,
	params: gameExpansionParamSchema,
	loader: ({ params, context: { queryClient } }) => {
		queryClient.query(getGame(params.gameId)).catch(noop);
		queryClient.query(getGameSessions(params.gameId)).catch(noop);
		queryClient.query(getSettings()).catch(noop);
	},
});

function RouteComponent() {
	const { gameId, expansionId } = Route.useParams();
	const { t } = useTranslation(["game", "games", "common", "expansions"]);
	const navigate = useNavigate();
	const { canWrite } = usePermissions();
	const { successToast, errorToast } = useToasts();
	const invalidator = useQueryInvalidator();
	const goBack = useBack("/games");
	const [dialog, setDialog] = useState<"edit" | "delete">();
	const [gameQuery, settingsQuery, sessionsQuery] = useQueries({
		queries: [getGame(gameId), getSettings(), getGameSessions(gameId)],
	});
	const game = gameQuery.data;
	const expansion = game?.expansions.find(({ id }) => id === expansionId);
	const notFound =
		(isApiError(gameQuery.error) && gameQuery.error.status === 404) || (gameQuery.isSuccess && !expansion);

	if (notFound || gameQuery.isError || settingsQuery.isError) {
		return (
			<BgtEmptyPage
				showHeader={false}
				icon={AlertTriangle}
				title={t(notFound ? "expansions.not-found" : "load-error.failed")}
				description={t(notFound ? "expansions.not-found-description" : "load-error.failed-description")}
				action={
					notFound
						? { label: t("load-error.back"), onClick: () => navigate({ to: "/games" }) }
						: {
								label: t("load-error.retry"),
								onClick: () => {
									void gameQuery.refetch();
									void settingsQuery.refetch();
								},
							}
				}
			/>
		);
	}

	const remove = async () => {
		try {
			await deleteExpansionCall(expansionId, gameId);
		} catch {
			errorToast("expansions:delete.failed");
			return;
		}
		successToast("expansions:delete.successfull");
		await navigate({ to: "/games/$gameId", params: { gameId } });
		await invalidator.invalidateGame(gameId);
	};

	return (
		<BgtPage>
			<BgtPageHeader backAction={goBack} backText={t("common:back")} />
			<BgtPageContent
				isLoading={gameQuery.isLoading || settingsQuery.isLoading}
				data={{ game, expansion, settings: settingsQuery.data }}
			>
				{({ game, expansion, settings }) => {
					const sessions = (sessionsQuery.data ?? []).filter((session) =>
						session.expansions.some(({ id }) => id === expansion.id),
					);
					return (
						<>
							<BgtDetailLayout
								sidebar={
									<>
										<div className="hidden lg:block motion-safe:animate-cover-settle">
											<BgtPoster title={expansion.title} image={expansion.image} />
										</div>
										<div className="max-lg:order-3">
											<GameAboutCard
												details={expansion}
												designers={expansion.designers}
												publishers={expansion.publishers}
												uiLanguage={settings.uiLanguage}
											/>
										</div>
									</>
								}
							>
								<div className="max-lg:order-1 flex items-start gap-3 motion-safe:animate-rise-in">
									<div className="size-16 shrink-0 lg:hidden">
										<BgtPoster title={expansion.title} image={expansion.image} />
									</div>
									<div className="min-w-0 flex-1">
										<GameHeader
											gameTitle={expansion.title}
											gameState={expansion.state}
											isLoaned={false}
											canWrite={canWrite}
											onAddSession={() => navigate({ to: `/sessions/new/${gameId}` })}
											onEdit={() => setDialog("edit")}
											onDelete={() => setDialog("delete")}
										/>
									</div>
								</div>
								<div className="max-lg:order-2 flex flex-col gap-2">
									<div className="flex flex-wrap items-center gap-2 text-sm">
										<BgtBadge color="primary" variant="soft">
											{t("games:table.expansion-tag")}
										</BgtBadge>
										<span className="text-white/70">
											{t("games:quick-view.expansion-of")}{" "}
											<Link
												to="/games/$gameId"
												params={{ gameId }}
												className="text-primary-text underline-offset-4 hover:underline"
											>
												{game.title}
											</Link>
										</span>
									</div>
									{expansion.description && <GameDescription description={expansion.description} />}
									<div className="flex flex-wrap gap-2">
										{expansion.bggId !== null && (
											<a
												href={`https://boardgamegeek.com/boardgame/${expansion.bggId}`}
												target="_blank"
												rel="noopener noreferrer"
												className={buttonVariants({
													variant: "secondary",
													size: "1",
													className: "pointer-coarse:min-h-11",
												})}
											>
												<SquareOutIcon className="size-4" />
												{t("games:columns.bgg")}
											</a>
										)}
										<Link
											to="/games/$gameId"
											params={{ gameId }}
											className={buttonVariants({
												variant: "secondary",
												size: "1",
												className: "pointer-coarse:min-h-11",
											})}
										>
											<PackageIcon className="size-4" />
											{t("expansions.to-base-game")}
										</Link>
									</div>
								</div>
								<div className="max-lg:order-4">
									<ExpansionCopyCard
										game={game}
										expansion={expansion}
										canWrite={canWrite}
										currency={settings.currency}
										dateFormat={settings.dateFormat}
										uiLanguage={settings.uiLanguage}
									/>
								</div>
								{sessions.length > 0 && (
									<div className="max-lg:order-5">
										<RecentSessionsCard
											sessions={sessions.slice(0, RECENT_SESSIONS)}
											dateFormat={settings.dateFormat}
											gameId={gameId}
										/>
									</div>
								)}
							</BgtDetailLayout>
							{dialog === "edit" && (
								<ExpansionEditModal
									gameId={gameId}
									expansion={expansion}
									gameTitle={game.title}
									bggEnabled={settings.bggStatus?.isConfigured ?? false}
									claudeEnabled={settings.gameLookupEnabled}
									close={() => setDialog(undefined)}
								/>
							)}
							<BgtDeleteModal
								open={dialog === "delete"}
								close={() => setDialog(undefined)}
								onDelete={remove}
								title={expansion.title}
								description={t("expansions.delete-description")}
							/>
						</>
					);
				}}
			</BgtPageContent>
		</BgtPage>
	);
}
