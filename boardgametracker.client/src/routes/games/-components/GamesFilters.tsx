import { useTranslation } from "react-i18next";
import CloseIcon from "@/assets/icons/x.svg?react";
import { BgtSimpleSelect } from "@/components/BgtForm/BgtSimpleSelect";
import { useCategories } from "@/hooks/useCategories";
import { type BgtSelectItem, type Game, GameState } from "@/models";
import { getItemStateTranslationKey } from "@/utils/ItemStateUtils";
import { COMMON_LANGUAGE_CODES, getLanguageName, LANGUAGE_INDEPENDENT, LANGUAGE_NONE } from "@/utils/languageUtils";
import { FilterChoice } from "./FilterChoice";

export type WeightBucket = "light" | "medium" | "heavy";
export type AgeBucket = "0-6" | "7-9" | "10-12" | "13plus";
export type GameSort = "title" | "plays" | "last-played" | "added" | "rating" | "weight";
export type GameType = "expansions" | "any";
export const NO_STORAGE = "none";

export interface GameFilterState {
	playerCount?: number;
	maxPlayTime?: number;
	weight?: WeightBucket;
	age?: AgeBucket;
}

export interface GamesFilterSearch {
	view?: "table";
	q?: string;
	category?: string;
	designer?: string;
	publisher?: string;
	players?: number;
	playTime?: number;
	weight?: WeightBucket;
	age?: AgeBucket;
	state?: GameState;
	language?: string;
	inStock?: boolean;
	storage?: string;
	type?: GameType;
	sort?: GameSort;
}

export const ANY = "any";

export const PLAYER_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8];
export const PLAY_TIMES = [30, 60, 90, 120, 180];
const WEIGHTS: WeightBucket[] = ["light", "medium", "heavy"];
const AGES: AgeBucket[] = ["0-6", "7-9", "10-12", "13plus"];

const matchesAge = (game: Game, bucket: AgeBucket): boolean => {
	const age = game.minAge;
	if (age === null || age <= 0) return false;
	if (bucket === "0-6") return age <= 6;
	if (bucket === "7-9") return age >= 7 && age <= 9;
	if (bucket === "10-12") return age >= 10 && age <= 12;
	return age >= 13;
};

const matchesPlayerCount = (game: Game, count: number): boolean => {
	const lo = game.minPlayers ?? game.maxPlayers;
	const hi = game.maxPlayers ?? game.minPlayers;
	if (lo === null || hi === null) return false;
	return count >= lo && count <= hi;
};

const matchesWeight = (game: Game, bucket: WeightBucket): boolean => {
	const weight = game.weight;
	if (weight === null || weight <= 0) return false;
	if (bucket === "light") return weight < 2;
	if (bucket === "medium") return weight >= 2 && weight <= 3;
	return weight > 3;
};

export const filterGames = (games: Game[], filters: GameFilterState): Game[] => {
	return games.filter((game) => {
		if (filters.playerCount !== undefined && !matchesPlayerCount(game, filters.playerCount)) return false;
		if (filters.maxPlayTime !== undefined) {
			if (game.maxPlayTime === null || game.maxPlayTime <= 0 || game.maxPlayTime > filters.maxPlayTime) return false;
		}
		if (filters.weight !== undefined && !matchesWeight(game, filters.weight)) return false;
		if (filters.age !== undefined && !matchesAge(game, filters.age)) return false;
		return true;
	});
};

export type ActiveFilterKey =
	| "category"
	| "designer"
	| "publisher"
	| "players"
	| "playTime"
	| "weight"
	| "age"
	| "state"
	| "language"
	| "inStock"
	| "storage";

const languageLabel = (t: (key: string) => string, language: string, uiLanguage: string) => {
	if (language === LANGUAGE_NONE) return t("game:language.none");
	if (language === LANGUAGE_INDEPENDENT) return t("game:language-independent");
	return getLanguageName(language, uiLanguage);
};

interface ActiveFilterChipsProps {
	search: GamesFilterSearch;
	storageName?: string;
	onRemove: (key: ActiveFilterKey) => void;
}

export const ActiveFilterChips = ({ search, storageName, onRemove }: ActiveFilterChipsProps) => {
	const { t, i18n } = useTranslation(["games", "game"]);
	const { categoryName } = useCategories();

	const chips: { key: ActiveFilterKey; name?: string; value?: string }[] = [
		{ key: "category", name: t("games:filters.category"), value: search.category && categoryName(search.category) },
		{ key: "designer", name: t("games:filters.designer"), value: search.designer },
		{ key: "publisher", name: t("games:filters.publisher"), value: search.publisher },
		{
			key: "players",
			name: t("games:filters.player-count"),
			value: search.players ? t("games:filters.player-count-value", { count: search.players }) : undefined,
		},
		{
			key: "playTime",
			name: t("games:filters.play-time"),
			value: search.playTime ? t("games:filters.play-time-value", { count: search.playTime }) : undefined,
		},
		{
			key: "weight",
			name: t("games:filters.weight"),
			value: search.weight && t(`games:filters.weight-${search.weight}`),
		},
		{ key: "age", name: t("games:filters.age"), value: search.age && t(`games:filters.age-${search.age}`) },
		{
			key: "state",
			name: t("games:columns.state"),
			value: search.state && t(getItemStateTranslationKey(search.state, false)),
		},
		{
			key: "language",
			name: t("games:columns.language"),
			value: search.language && languageLabel(t, search.language, i18n.language),
		},
		{ key: "inStock", value: search.inStock ? t("games:filters.in-stock-only") : undefined },
		{ key: "storage", name: t("games:filters.storage.label"), value: search.storage && storageName },
	];

	return (
		<>
			{chips
				.filter((chip) => chip.value)
				.map((chip) => {
					const label = chip.name ? `${chip.name}: ${chip.value}` : (chip.value ?? "");
					return (
						<button
							key={chip.key}
							type="button"
							onClick={() => onRemove(chip.key)}
							aria-label={t("games:filters.remove", { name: label })}
							className="flex items-center gap-2 px-3 py-1 rounded-full text-xs text-chip-selected bg-primary/20 border border-primary/30 hover:bg-primary/30 cursor-pointer"
						>
							{label}
							<CloseIcon className="size-3" aria-hidden />
						</button>
					);
				})}
		</>
	);
};

interface Props {
	categoryItems: BgtSelectItem[];
	designers: string[];
	publishers: string[];
	storageItems: BgtSelectItem[];
	search: GamesFilterSearch;
	onChange: (partial: Partial<GamesFilterSearch>) => void;
}

const nameItems = (names: string[]) => names.map((name) => ({ value: name, label: name }));

export const GamesFilters = (props: Props) => {
	const { categoryItems, designers, publishers, storageItems, search, onChange } = props;
	const { t, i18n } = useTranslation(["games", "game"]);

	const stateItems = Object.values(GameState).map((value) => ({
		value,
		label: t(getItemStateTranslationKey(value, false)),
	}));
	const languageItems = [LANGUAGE_NONE, LANGUAGE_INDEPENDENT, ...COMMON_LANGUAGE_CODES].map((code) => ({
		value: code,
		label: languageLabel(t, code, i18n.language),
	}));

	const select = (
		key: "category" | "designer" | "publisher" | "state" | "language" | "storage",
		label: string,
		items: BgtSelectItem[],
	) => (
		<BgtSimpleSelect
			className="w-full"
			label={label}
			value={search[key] ?? ANY}
			items={[{ value: ANY, label: t("games:filters.any") }, ...items]}
			hasSearch={key !== "state"}
			onValueChange={(next) => onChange({ [key]: next === ANY ? undefined : String(next) })}
		/>
	);

	const group = "flex min-w-0 flex-col gap-3 border-t border-card-border pt-4 first:border-t-0 first:pt-0";
	const heading = "float-left mb-1 w-full text-xs font-bold uppercase tracking-wider text-stat-title";

	return (
		<div className="flex flex-col gap-5">
			<fieldset className={group}>
				<legend className={heading}>{t("games:filters.group-game")}</legend>
				{select("category", t("games:filters.category"), categoryItems)}
				{select("designer", t("games:filters.designer"), nameItems(designers))}
				{select("publisher", t("games:filters.publisher"), nameItems(publishers))}
			</fieldset>
			<fieldset className={group}>
				<legend className={heading}>{t("games:filters.group-table")}</legend>
				<FilterChoice
					label={t("games:filters.player-count")}
					value={search.players}
					options={PLAYER_COUNTS.map((count) => ({
						value: count,
						label: String(count),
						name: t("games:filters.player-count-value", { count }),
					}))}
					onChange={(players) => onChange({ players })}
				/>
				<FilterChoice
					label={t("games:filters.play-time")}
					value={search.playTime}
					options={PLAY_TIMES.map((count) => ({
						value: count,
						label: t("games:filters.play-time-value", { count }),
					}))}
					onChange={(playTime) => onChange({ playTime })}
				/>
				<FilterChoice
					label={t("games:filters.age")}
					value={search.age}
					options={AGES.map((value) => ({ value, label: t(`games:filters.age-${value}`) }))}
					onChange={(age) => onChange({ age })}
				/>
				<FilterChoice
					label={t("games:filters.weight")}
					value={search.weight}
					options={WEIGHTS.map((value) => ({ value, label: t(`games:filters.weight-${value}`) }))}
					onChange={(weight) => onChange({ weight })}
				/>
			</fieldset>
			<fieldset className={group}>
				<legend className={heading}>{t("games:filters.group-copy")}</legend>
				{select("state", t("games:columns.state"), stateItems)}
				{select("language", t("games:columns.language"), languageItems)}
				{select("storage", t("games:filters.storage.label"), storageItems)}
			</fieldset>
		</div>
	);
};
