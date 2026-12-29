import type { AnyFieldApi } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BgtAvatar } from "@/components/BgtAvatar/BgtAvatar";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtDatePicker, BgtInputField, BgtSelect } from "@/components/BgtForm";
import { useAppForm } from "@/hooks/form";
import { BggSearchSchema, GameState } from "@/models";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";
import { toInputDate } from "@/utils/dateUtils";
import { handleFormSubmit } from "@/utils/formUtils";
import { getItemStateTranslationKey } from "@/utils/ItemStateUtils";
import { zodValidator } from "@/utils/zodValidator";
import { useBggExpansionImport } from "../-hooks/useBggExpansionImport";

interface Props {
	expansion: BggSearchResult;
	onCancel: () => void;
}

export const BggExpansionForm = ({ expansion, onCancel }: Props) => {
	const { t } = useTranslation(["game", "common"]);
	const navigate = useNavigate();
	const { save, isPending, settings } = useBggExpansionImport({
		onSuccess: (game) => {
			navigate({ to: `/games/${game.id}` });
		},
	});

	const form = useAppForm({
		defaultValues: {
			price: undefined as number | undefined,
			additionDate: toInputDate(undefined, true),
			state: GameState.Owned,
		},
		onSubmit: async ({ value }) => {
			const search = BggSearchSchema.parse({ ...value, bggId: String(expansion.bggId), hasScoring: true });
			await save(search).catch(() => {});
		},
	});

	return (
		<form onSubmit={handleFormSubmit(form)} className="w-full flex flex-col gap-4">
			<BgtAvatar image={expansion.image} title={expansion.title} size="large" withTitle />
			<p className="text-cancel">{t("new.search.expansion-hint")}</p>
			<form.Field name="price" validators={zodValidator(BggSearchSchema, "price")}>
				{(field: AnyFieldApi) => (
					<BgtInputField
						field={field}
						disabled={isPending}
						label={t("price.label")}
						type="decimal"
						placeholder={t("price.placeholder")}
						prefixLabel={settings?.currency}
					/>
				)}
			</form.Field>
			<form.Field name="additionDate" validators={zodValidator(BggSearchSchema, "additionDate")}>
				{(field: AnyFieldApi) => <BgtDatePicker field={field} disabled={isPending} label={t("added-date.label")} />}
			</form.Field>
			<form.Field name="state" validators={zodValidator(BggSearchSchema, "state")}>
				{(field: AnyFieldApi) => (
					<BgtSelect
						field={field}
						disabled={isPending}
						label={t("state.label")}
						items={Object.values(GameState).map((value) => ({
							label: t(getItemStateTranslationKey(value, false)),
							value,
						}))}
					/>
				)}
			</form.Field>
			<div className="flex justify-between gap-3">
				<BgtButton variant="cancel" type="button" onClick={onCancel} disabled={isPending}>
					{t("common:back")}
				</BgtButton>
				<BgtButton type="submit" variant="primary" disabled={isPending} className="flex-1">
					{t("expansions.manual.add")}
				</BgtButton>
			</div>
		</form>
	);
};
