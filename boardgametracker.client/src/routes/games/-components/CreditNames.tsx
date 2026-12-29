import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const VISIBLE_NAMES = 3;

interface Props {
	names: string[];
	filter: "designer" | "publisher";
}

export const CreditNames = ({ names, filter }: Props) => {
	const { t } = useTranslation("game");
	const [showAll, setShowAll] = useState(false);
	const visible = showAll ? names : names.slice(0, VISIBLE_NAMES);
	const hidden = names.length - visible.length;

	return (
		<span className="flex min-w-0 flex-col items-end text-right">
			{visible.map((name) => (
				<Link
					key={name}
					to="/games"
					search={{ [filter]: name, type: "any" }}
					className="text-primary-text underline-offset-4 hover:underline"
				>
					{name}
				</Link>
			))}
			{hidden > 0 && (
				<button
					type="button"
					onClick={() => setShowAll(true)}
					className="cursor-pointer text-sm font-normal text-white/60 hover:text-white pointer-coarse:min-h-11"
				>
					{t("facts.more-names", { count: hidden })}
				</button>
			)}
		</span>
	);
};
