import { cx } from "class-variance-authority";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { withForm } from "@/hooks/form";
import type { GameLookup } from "@/models/Games/GameLookup";
import { gameFormOpts } from "../-utils/gameFormOpts";
import {
	type ChoicePart,
	choiceParts,
	creditFields,
	defaultSource,
	detailFields,
	type GameSource,
	type GameSources,
	gameSources,
	hasPart,
	statFields,
} from "../-utils/gameSources";
import { joinNames } from "../-utils/names";
import { ClaudeProgress } from "./ClaudeProgress";

export const GameSourcePicker = withForm({
	...gameFormOpts,
	props: {
		disabled: false,
		sources: { claudePending: false } as GameSources,
	},
	render: function Render({ form, disabled, sources }) {
		const { t, i18n } = useTranslation("game");
		const { current, bgg, claude, claudePending } = sources;
		const initialSource = current ? "current" : "bgg";
		const [chosen, setChosen] = useState<Record<ChoicePart, GameSource>>({
			title: initialSource,
			details: initialSource,
			description: initialSource,
		});
		const touched = useRef(new Set<ChoicePart>());

		const apply = useCallback(
			(part: ChoicePart, source: GameSource, values: GameLookup) => {
				if (part === "title") {
					form.setFieldValue("title", values.title);
				} else if (part === "description") {
					form.setFieldValue("description", values.description ?? "");
				} else {
					for (const field of detailFields) {
						form.setFieldValue(field, values[field] ?? current?.[field] ?? undefined);
					}
					for (const field of creditFields) {
						const names = values[field].length > 0 ? values[field] : (current?.[field] ?? []);
						form.setFieldValue(field, joinNames(names));
					}
					if (current && source !== "claude") {
						for (const field of statFields) {
							form.setFieldValue(field, values[field] ?? current[field] ?? undefined);
						}
						form.setFieldValue("importBggDetails", source === "bgg");
					}
				}
				setChosen((previous) => ({ ...previous, [part]: source }));
			},
			[form, current],
		);

		useEffect(() => {
			if (current || !bgg || !claude) return;
			const { title, description } = form.state.values;
			const unedited = { title: title === bgg.title, description: description === (bgg.description ?? "") };
			for (const part of ["title", "description"] as const) {
				if (
					!touched.current.has(part) &&
					unedited[part] &&
					defaultSource(part, i18n.language) === "claude" &&
					hasPart(claude, part)
				) {
					apply(part, "claude", claude);
				}
			}
		}, [current, bgg, claude, apply, form, i18n.language]);

		if (!bgg && !(current && claude)) return null;

		if (!current && !claude) {
			return claudePending ? <ClaudeProgress label={t("new.sources.pending")} /> : null;
		}

		return (
			<fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<legend className="mb-2 text-sm font-medium">{t("new.sources.heading")}</legend>
				{choiceParts.map((part) => (
					<fieldset key={part} className="flex flex-col gap-1">
						<legend className="mb-1 text-sm text-cancel">{t(`new.sources.${part}`)}</legend>
						<div className="flex rounded-lg bg-input p-1">
							{gameSources.map((source) => {
								const values = sources[source];
								if (!values) return null;
								return (
									<button
										key={source}
										type="button"
										disabled={disabled || (source !== "current" && !hasPart(values, part))}
										aria-pressed={chosen[part] === source}
										onClick={() => {
											touched.current.add(part);
											apply(part, source, values);
										}}
										className={cx(
											"flex-1 rounded-md px-3 py-1.5 text-sm cursor-pointer disabled:cursor-default disabled:opacity-40",
											chosen[part] === source ? "bg-primary text-white" : "hover:bg-white/5",
										)}
									>
										{t(`new.sources.${source}`)}
									</button>
								);
							})}
						</div>
					</fieldset>
				))}
			</fieldset>
		);
	},
});
