import { cx } from "class-variance-authority";
import { useTranslation } from "react-i18next";
import PackageIcon from "@/assets/icons/package.svg?react";

interface Props {
	titles: string[];
	className?: string;
}

export const SessionExpansions = ({ titles, className }: Props) => {
	const { t } = useTranslation("common");

	if (titles.length === 0) return null;

	return (
		<span className={cx("flex min-w-0 items-start gap-1 text-xs text-primary-text", className)}>
			<PackageIcon aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
			<span className="min-w-0 wrap-anywhere">{t("common:with-expansions", { names: titles.join(", ") })}</span>
		</span>
	);
};
