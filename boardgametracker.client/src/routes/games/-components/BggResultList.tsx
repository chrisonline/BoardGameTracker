import { useTranslation } from "react-i18next";
import { BgtAvatar } from "@/components/BgtAvatar/BgtAvatar";
import type { BggSearchResult } from "@/models/Games/BggSearchResult";

interface Props {
	results: BggSearchResult[];
	onSelect: (result: BggSearchResult) => void;
	disabled: boolean;
}

export const BggResultList = ({ results, onSelect, disabled }: Props) => {
	const { t } = useTranslation("game");

	if (results.length === 0) {
		return (
			<p role="status" className="text-cancel">
				{t("new.search.empty")}
			</p>
		);
	}

	return (
		<ul aria-label={t("new.search.results")} className="flex flex-col gap-1">
			{results.map((result) => (
				<li key={result.bggId}>
					<button
						type="button"
						disabled={disabled}
						onClick={() => onSelect(result)}
						className="w-full flex items-center gap-3 rounded-lg p-2 text-left cursor-pointer hover:bg-white/5 disabled:opacity-50"
					>
						<BgtAvatar image={result.image} title={result.title} size="large" />
						<span className="flex flex-col min-w-0">
							<span className="font-medium">{result.title}</span>
							<span className="text-sm text-cancel">
								{[result.yearPublished, result.isExpansion && t("new.search.expansion"), result.matchedTitle]
									.filter(Boolean)
									.join(" · ")}
							</span>
						</span>
					</button>
				</li>
			))}
		</ul>
	);
};
