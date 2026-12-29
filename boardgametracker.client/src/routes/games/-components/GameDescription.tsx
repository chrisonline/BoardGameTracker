import { cx } from "class-variance-authority";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { BgtText } from "@/components/BgtText/BgtText";

const LONG_DESCRIPTION_LENGTH = 180;

export const GameDescription = ({ description }: { description: string }) => {
	const { t } = useTranslation("game");
	const id = useId();
	const [expanded, setExpanded] = useState(false);

	return (
		<div className="flex max-w-4xl flex-col items-start gap-1">
			<BgtText id={id} className={cx("text-white/70", !expanded && "line-clamp-3 xl:line-clamp-2")}>
				{description}
			</BgtText>
			{description.length > LONG_DESCRIPTION_LENGTH && (
				<button
					type="button"
					aria-expanded={expanded}
					aria-controls={id}
					onClick={() => setExpanded((value) => !value)}
					className="text-sm text-primary-text hover:text-indigo-300 cursor-pointer pointer-coarse:min-h-11"
				>
					{expanded ? t("about.show-less") : t("about.show-more")}
				</button>
			)}
		</div>
	);
};
