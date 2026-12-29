import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtSimpleCheckbox } from "@/components/BgtForm";
import { type LookupPart, lookupParts } from "../-utils/gameSources";

interface Props {
	initial: readonly LookupPart[];
	onSearch: (parts: LookupPart[]) => void;
	disabled: boolean;
}

export const ClaudePartsPicker = ({ initial, onSearch, disabled }: Props) => {
	const { t } = useTranslation("game");
	const id = useId();
	const [parts, setParts] = useState<readonly LookupPart[]>(initial);

	return (
		<fieldset className="flex flex-col gap-3 rounded-lg bg-white/5 p-3">
			<legend className="sr-only">{t("update.refresh.parts.title")}</legend>
			<p aria-hidden="true" className="text-sm font-medium">
				{t("update.refresh.parts.title")}
			</p>
			<div className="flex flex-wrap gap-x-5 gap-y-2">
				{lookupParts.map((part) => (
					<BgtSimpleCheckbox
						key={part}
						id={`${id}-${part}`}
						label={t(`update.refresh.parts.${part}`)}
						checked={parts.includes(part)}
						onCheckedChange={(checked) =>
							setParts(lookupParts.filter((other) => (other === part ? checked : parts.includes(other))))
						}
						disabled={disabled}
					/>
				))}
			</div>
			<p className="text-xs text-cancel">{t("update.refresh.parts.hint")}</p>
			<BgtButton
				type="button"
				variant="primary"
				className="self-start"
				disabled={disabled || parts.length === 0}
				onClick={() => onSearch([...parts])}
			>
				<SparklesIcon className="size-5" />
				{t("update.refresh.parts.start")}
			</BgtButton>
		</fieldset>
	);
};
