import { useTranslation } from "react-i18next";
import { BgtSimpleSelect } from "@/components/BgtForm";
import { type ExpansionSort, expansionSorts } from "../-utils/expansionSort";

interface Props {
	value: ExpansionSort;
	onChange: (sort: ExpansionSort) => void;
}

export const ExpansionSortSelect = ({ value, onChange }: Props) => {
	const { t } = useTranslation("game");
	return (
		<BgtSimpleSelect
			aria-label={t("expansions.sort.label")}
			items={expansionSorts.map((sort) => ({ value: sort, label: t(`expansions.sort.${sort}`) }))}
			value={value}
			onValueChange={(sort) => onChange(sort as ExpansionSort)}
		/>
	);
};
