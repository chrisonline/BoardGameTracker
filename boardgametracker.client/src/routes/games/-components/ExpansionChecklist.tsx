import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BgtAvatar } from "@/components/BgtAvatar/BgtAvatar";
import { BgtSimpleCheckbox, BgtSimpleInputField } from "@/components/BgtForm";
import { BgtText } from "@/components/BgtText/BgtText";
import { type ExpansionSort, sortExpansions } from "../-utils/expansionSort";
import { titleWords } from "../-utils/expansionTitles";
import { ExpansionSortSelect } from "./ExpansionSortSelect";

const MIN_ITEMS_FOR_SEARCH = 6;

export interface ChecklistItem {
	key: string;
	title: string;
	yearPublished: number | null;
	details?: (string | number | null | undefined | false)[];
	searchNames?: string[];
	image: string | null;
	checked: boolean;
	disabled?: boolean;
}

interface Props {
	items: ChecklistItem[];
	onToggle: (key: string, checked: boolean) => void;
	disabled: boolean;
}

export const ExpansionChecklist = ({ items, onToggle, disabled }: Props) => {
	const { t } = useTranslation("game");
	const [filter, setFilter] = useState("");
	const wanted = titleWords(filter).split(" ");
	const [sort, setSort] = useState<ExpansionSort>("year");
	const visible = sortExpansions(items, sort).filter((item) => {
		const names = [item.title, ...(item.searchNames ?? [])].map(titleWords);
		return names.some((name) => wanted.every((word) => name.includes(word)));
	});

	return (
		<div className="flex flex-col gap-3">
			{items.length >= MIN_ITEMS_FOR_SEARCH && (
				<div className="flex flex-col gap-1">
					<BgtSimpleInputField
						type="text"
						value={filter}
						placeholder={t("expansions.all.search")}
						ariaLabel={t("expansions.all.search")}
						onChange={(event) => setFilter(event.target.value)}
					/>
					<BgtText size="1" color="gray">
						{t("expansions.all.count", {
							visible: visible.length,
							total: items.length,
							selected: items.filter((item) => item.checked).length,
						})}
					</BgtText>
				</div>
			)}
			{items.length > 1 && <ExpansionSortSelect value={sort} onChange={setSort} />}
			{visible.length === 0 && <p className="text-cancel">{t("expansions.all.no-match")}</p>}
			<ul className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto">
				{visible.map((item) => {
					const details = [item.yearPublished, ...(item.details ?? [])].filter(Boolean).join(" · ");
					const detailsId = `expansion-${item.key}-details`;
					return (
						<li key={item.key} className="flex items-center gap-3">
							<BgtAvatar image={item.image} title={item.title} size="large" />
							<div className="flex min-w-0 flex-col gap-1">
								<BgtSimpleCheckbox
									id={`expansion-${item.key}`}
									label={item.title}
									aria-describedby={details ? detailsId : undefined}
									checked={item.checked}
									onCheckedChange={(checked) => onToggle(item.key, checked)}
									disabled={disabled || item.disabled}
								/>
								{details && (
									<span id={detailsId} className="pl-6 text-xs text-cancel">
										{details}
									</span>
								)}
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
};
