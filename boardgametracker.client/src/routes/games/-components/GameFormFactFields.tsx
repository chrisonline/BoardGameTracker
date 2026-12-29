import type { AnyFieldApi } from "@tanstack/react-form";
import { useTranslation } from "react-i18next";
import { BgtInputField } from "@/components/BgtForm";
import { withForm } from "@/hooks/form";
import { CreateGameSchema } from "@/models";
import { rangeValidator, zodValidator } from "@/utils/zodValidator";
import { gameFormOpts } from "../-utils/gameFormOpts";

export const GameFormFactFields = withForm({
	...gameFormOpts,
	props: {
		disabled: false,
	},
	render: function Render({ form, disabled }) {
		const { t } = useTranslation("game");

		return (
			<>
				<form.Field name="yearPublished" validators={zodValidator(CreateGameSchema, "yearPublished")}>
					{(field: AnyFieldApi) => (
						<BgtInputField field={field} label={t("new.manual.year.label")} type="number" disabled={disabled} />
					)}
				</form.Field>
				<form.Field name="minAge" validators={zodValidator(CreateGameSchema, "minAge")}>
					{(field: AnyFieldApi) => (
						<BgtInputField field={field} label={t("new.manual.min-age.label")} type="number" disabled={disabled} />
					)}
				</form.Field>
				<form.Field name="minPlayers" validators={rangeValidator(CreateGameSchema, "minPlayers", "maxPlayers", "min")}>
					{(field: AnyFieldApi) => (
						<BgtInputField field={field} label={t("new.manual.min-players.label")} type="number" disabled={disabled} />
					)}
				</form.Field>
				<form.Field name="maxPlayers" validators={rangeValidator(CreateGameSchema, "maxPlayers", "minPlayers", "max")}>
					{(field: AnyFieldApi) => (
						<BgtInputField field={field} label={t("new.manual.max-players.label")} type="number" disabled={disabled} />
					)}
				</form.Field>
				{(["designers", "publishers"] as const).map((name) => (
					<form.Field key={name} name={name} validators={zodValidator(CreateGameSchema, name)}>
						{(field: AnyFieldApi) => (
							<BgtInputField
								field={field}
								label={t(`new.manual.${name}.label`)}
								placeholder={t("new.manual.names-hint")}
								type="text"
								disabled={disabled}
							/>
						)}
					</form.Field>
				))}
			</>
		);
	},
});
