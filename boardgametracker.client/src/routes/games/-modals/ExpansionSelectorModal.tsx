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
import { BgtSegmentedControl } from "@/components/BgtSegmentedControl/BgtSegmentedControl";
import type { Expansion, ExpansionChoice, ExpansionLink, ModalProps } from "@/models";
import type { ExpansionLookup } from "@/models/Games/ExpansionLookup";
import type { GameLookup } from "@/models/Games/GameLookup";
import { ClaudeProgress } from "../-components/ClaudeProgress";
import { ExpansionChecklist } from "../-components/ExpansionChecklist";
import { useClaudeExpansions } from "../-hooks/useClaudeExpansions";
import { useExpansionSelectorModal } from "../-hooks/useExpansionSelectorModal";
import { isSameExpansion } from "../-utils/expansionTitles";
import { noDetails } from "../-utils/gameSources";

export interface AddedExpansion {
	expansion: Expansion;
	claude?: GameLookup;
}

interface Props extends ModalProps {
	gameId: number;
	gameTitle: string;
	owned: Expansion[];
	isLinked?: boolean;
	bggEnabled?: boolean;
	lookupEnabled?: boolean;
	onAdded?: (added: AddedExpansion[]) => void;
}

const toLookup = ({ title, yearPublished, image }: ExpansionLookup): GameLookup => ({
	...noDetails,
	title,
	yearPublished,
	bggId: null,
	images: image ? [image] : [],
});

export const ExpansionSelectorModal = (props: Props) => {
	const { open, close, gameId, gameTitle, owned, isLinked = true, bggEnabled = true, lookupEnabled, onAdded } = props;
	const { t } = useTranslation(["game", "common"]);
	const [source, setSource] = useState<"bgg" | "claude">(isLinked || !lookupEnabled ? "bgg" : "claude");
	const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());

	const bgg = useExpansionSelectorModal({ gameId, gameTitle, owned, enabled: isLinked });
	const claude = useClaudeExpansions({ gameId, gameTitle });
	const isSaving = bgg.isPending || claude.isAdding;

	const linkedIds = owned.flatMap((expansion) => (expansion.bggId === null ? [] : [expansion.bggId]));
	const isOwned = ({ id, manualId }: Pick<ExpansionLink, "id" | "manualId">) =>
		linkedIds.includes(id) || manualId !== undefined;
	const isSelected = (link: ExpansionLink) => toggled.get(`bgg:${link.id}`) ?? isOwned(link);

	const claudeItems = (claude.expansions ?? []).map((found) => {
		const link = bgg.expansions.find(({ value, names }) =>
			[value, ...names].some((name) => isSameExpansion(name, found.title, gameTitle)),
		);
		const alreadyOwned =
			(link !== undefined && isOwned(link)) ||
			owned.some((expansion) => isSameExpansion(expansion.title, found.title, gameTitle));
		return { found, link, alreadyOwned, key: link ? `bgg:${link.id}` : `claude:${found.title}` };
	});
	const newFromClaude = claudeItems.filter(({ link, alreadyOwned, key }) => !link && !alreadyOwned && toggled.get(key));
	const claudeKeys = new Map(claudeItems.map(({ found, key }) => [found.title, key]));

	const toggle = (key: string, checked: boolean) => setToggled((current) => new Map(current).set(key, checked));

	const saveBgg = async (): Promise<AddedExpansion[]> => {
		const claudeFor = (bggId: number | null) => claudeItems.find(({ link }) => link?.id === bggId)?.found;
		const listed = new Set(bgg.expansions.map(({ id }) => id));
		const selected = bgg.expansions.filter(isSelected);
		const choices = selected.flatMap<ExpansionChoice>((link) => {
			const { id, value, original, manualId } = link;
			if (manualId !== undefined) return [{ bggId: id, title: null, expansionId: manualId }];
			const current = owned.find((expansion) => expansion.bggId === id);
			const title = value === original && !current ? (claudeFor(id)?.title ?? original) : value;
			const keepsTitle = title === original || (current !== undefined && current.title !== original);
			return keepsTitle ? [] : [{ bggId: id, title: title.slice(0, 200), expansionId: null }];
		});
		const saved = await bgg.saveExpansions({
			gameId,
			expansionBggIds: [...linkedIds.filter((id) => !listed.has(id)), ...selected.map(({ id }) => id)],
			choices,
		});
		const known = new Set(owned.map(({ id }) => id));
		return saved
			.filter(({ id }) => !known.has(id))
			.map((expansion) => {
				const found = claudeFor(expansion.bggId);
				return { expansion, claude: found && toLookup(found) };
			});
	};

	const save = async () => {
		const added = isLinked ? await saveBgg() : [];
		if (newFromClaude.length > 0) {
			const created = await claude.addExpansions(newFromClaude.map(({ found }) => found));
			added.push(...created.map((expansion, index) => ({ expansion, claude: toLookup(newFromClaude[index].found) })));
		}
		if (added.length > 0 && onAdded) {
			onAdded(added);
		} else {
			close();
		}
	};

	return (
		<BgtDialog open={open} onClose={close}>
			<BgtDialogContent>
				<BgtDialogTitle>{t("expansions.title")}</BgtDialogTitle>
				<BgtDialogDescription>{t("expansions.all.description")}</BgtDialogDescription>
				<div className="my-4 flex flex-col gap-3">
					{bggEnabled && lookupEnabled && (
						<BgtSegmentedControl
							className="self-start"
							aria-label={t("expansions.all.source")}
							options={[
								{ value: "bgg", label: "BoardGameGeek" },
								{ value: "claude", label: "Claude" },
							]}
							value={source}
							onChange={setSource}
						/>
					)}
					{claude.isLoading && (
						<ClaudeProgress label={t("expansions.all.claude-searching")} startedAt={claude.startedAt} />
					)}
					{source === "bgg" ? (
						<>
							{isLinked && <p className="text-sm text-cancel">{t("expansions.all.source-bgg")}</p>}
							{bgg.isLoading && <div>{t("common:loading-data")}</div>}
							{bgg.isLoadingDetails && (
								<p role="status" className="text-sm text-cancel">
									{t("expansions.all.loading-details")}
								</p>
							)}
							{!bgg.isLoading && bgg.expansions.length === 0 && (
								<p className="text-cancel">{t(isLinked ? "expansions.all.empty" : "expansions.all.not-linked")}</p>
							)}
							{bgg.expansions.length > 0 && (
								<ExpansionChecklist
									key="bgg"
									items={bgg.expansions.map((link) => ({
										key: `bgg:${link.id}`,
										title: link.value,
										yearPublished: link.yearPublished,
										details: [
											link.original !== link.value && link.original,
											link.manualId !== undefined && t("expansions.all.will-link"),
										],
										searchNames: link.names,
										image: link.image ?? null,
										checked: isSelected(link),
									}))}
									onToggle={toggle}
									disabled={isSaving}
								/>
							)}
						</>
					) : (
						<>
							<p className="text-sm text-cancel">{t("expansions.all.source-claude")}</p>
							{!claude.isLoading && claude.error && <p role="alert">{claude.error}</p>}
							{!claude.isLoading && !claude.expansions && (
								<>
									<p className="text-sm">{t("expansions.all.claude-idle")}</p>
									<BgtButton type="button" variant="primary" className="self-start" onClick={claude.search}>
										<SparklesIcon className="size-5" />
										{t(claude.error ? "common:try-again" : "expansions.all.claude-search")}
									</BgtButton>
								</>
							)}
							{claude.expansions?.length === 0 && <p className="text-cancel">{t("expansions.all.empty")}</p>}
							{claudeItems.length > 0 && (
								<ExpansionChecklist
									key="claude"
									items={claudeItems.map(({ found, link, alreadyOwned, key }) => ({
										key: found.title,
										title: found.title,
										yearPublished: found.yearPublished,
										details: [alreadyOwned && t("expansions.all.owned")],
										searchNames: link?.names,
										image: found.image ? `data:image/webp;base64,${found.image}` : (link?.image ?? null),
										checked: alreadyOwned || !!toggled.get(key),
										disabled: alreadyOwned,
									}))}
									onToggle={(title, checked) => toggle(claudeKeys.get(title) ?? title, checked)}
									disabled={isSaving || bgg.isLoading || bgg.isLoadingDetails}
								/>
							)}
						</>
					)}
				</div>
				<BgtDialogFooter
					onCancel={close}
					confirmLabel={isLinked || lookupEnabled ? t("expansions.update") : undefined}
					onConfirm={save}
					disabled={bgg.isLoading || (!isLinked && newFromClaude.length === 0)}
					loading={isSaving}
				/>
			</BgtDialogContent>
		</BgtDialog>
	);
};
