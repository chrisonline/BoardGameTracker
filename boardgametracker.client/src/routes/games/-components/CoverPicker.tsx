import { cx } from "class-variance-authority";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
	label?: string;
	covers: File[];
	selected: File | null | undefined;
	onSelect: (cover: File) => void;
	disabled: boolean;
}

export const CoverPicker = ({ label, covers, selected, onSelect, disabled }: Props) => {
	const { t } = useTranslation("game");
	const [urls, setUrls] = useState<string[]>([]);

	useEffect(() => {
		const created = covers.map((cover) => URL.createObjectURL(cover));
		setUrls(created);
		return () => {
			for (const url of created) {
				URL.revokeObjectURL(url);
			}
		};
	}, [covers]);

	if (covers.length === 0) return null;

	return (
		<fieldset className="flex flex-col gap-2">
			<legend className="mb-2 text-sm font-medium">{label ?? t("new.lookup.covers")}</legend>
			<div className="flex flex-row flex-wrap gap-2">
				{urls.map((url, index) => (
					<button
						key={url}
						type="button"
						disabled={disabled}
						aria-label={t("new.lookup.cover", { number: index + 1 })}
						aria-pressed={covers[index] === selected}
						onClick={() => onSelect(covers[index])}
						className={cx(
							"size-20 overflow-hidden rounded-md border-2 cursor-pointer",
							covers[index] === selected ? "border-primary" : "border-transparent hover:border-gray-400",
						)}
					>
						<img src={url} alt="" className="size-full object-contain" />
					</button>
				))}
			</div>
		</fieldset>
	);
};
