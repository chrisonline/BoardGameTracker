import { useTranslation } from "react-i18next";
import { BgtCard } from "@/components/BgtCard/BgtCard";
import { BgtFieldLabel, BgtSimpleSelect } from "@/components/BgtForm";
import { ExpansionStorageField } from "@/components/BgtStorage/ExpansionStorageField";
import { useNumberFormat } from "@/hooks/useNumberFormat";
import { type Expansion, type Game, GameState } from "@/models";
import { toDisplay } from "@/utils/dateUtils";
import { getItemStateTranslationKey } from "@/utils/ItemStateUtils";
import { useInlineExpansionUpdate } from "../-hooks/useInlineExpansionUpdate";
import { PriceInput } from "./PriceInput";

interface Props {
	game: Game;
	expansion: Expansion;
	canWrite: boolean;
	currency: string;
	dateFormat: string;
	uiLanguage: string;
}

export const ExpansionCopyCard = ({ game, expansion, canWrite, currency, dateFormat, uiLanguage }: Props) => {
	const { t } = useTranslation(["game", "storage", "statistics"]);
	const { price } = useNumberFormat();
	const { updateExpansion } = useInlineExpansionUpdate();
	const sold = expansion.state === GameState.Sold;
	const stateItems = Object.values(GameState).map((value) => ({
		value,
		label: t(getItemStateTranslationKey(value, false)),
	}));
	const prices = [
		{ field: "buyingPrice" as const, label: t("price.label"), show: true },
		{ field: "soldPrice" as const, label: t("update.sold-price.label"), show: sold },
	].filter(({ show }) => show);

	return (
		<BgtCard title={t("facts.your-copy")}>
			<div className="grid gap-4 sm:grid-cols-2">
				{canWrite ? (
					<BgtSimpleSelect
						label={t("state.label")}
						items={stateItems}
						value={expansion.state}
						onValueChange={(state) => updateExpansion(game.id, { ...expansion, state: state as GameState })}
					/>
				) : (
					<div>
						<BgtFieldLabel>{t("state.label")}</BgtFieldLabel>
						<p>{t(getItemStateTranslationKey(expansion.state, false))}</p>
					</div>
				)}
				{prices.map(({ field, label }) => (
					<div key={field} className="flex flex-col">
						<BgtFieldLabel>{label}</BgtFieldLabel>
						{canWrite ? (
							<PriceInput
								value={expansion[field]}
								onCommit={(value) => updateExpansion(game.id, { ...expansion, [field]: value })}
								ariaLabel={label}
								placeholder={label}
								currency={currency}
							/>
						) : (
							<p className="font-bold tabular-nums text-card-value">
								{expansion[field] == null ? "-" : price(expansion[field], currency)}
							</p>
						)}
					</div>
				))}
				<div className="flex flex-col gap-1">
					<BgtFieldLabel>{t("storage:picker.label")}</BgtFieldLabel>
					<ExpansionStorageField expansion={expansion} baseTitle={game.title} canWrite={canWrite} />
				</div>
				{expansion.additionDate && (
					<div>
						<BgtFieldLabel>{t("statistics:added")}</BgtFieldLabel>
						<p>{toDisplay(expansion.additionDate, dateFormat, uiLanguage)}</p>
					</div>
				)}
			</div>
		</BgtCard>
	);
};
