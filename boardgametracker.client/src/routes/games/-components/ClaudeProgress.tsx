import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import SparklesIcon from "@/assets/icons/sparkles.svg?react";

const USUAL_SECONDS = 60;

interface Props {
	label?: string;
	startedAt?: number;
}

export const ClaudeProgress = ({ label, startedAt }: Props) => {
	const { t } = useTranslation("game");
	const [mountedAt] = useState(Date.now);
	const [now, setNow] = useState(Date.now);
	const seconds = Math.max(0, Math.round((now - (startedAt || mountedAt)) / 1000));

	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, []);

	return (
		<div className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3">
			<div className="flex items-center gap-2 text-sm">
				<SparklesIcon className="size-5 shrink-0 text-primary motion-safe:animate-pulse" aria-hidden="true" />
				<p role="status" className="min-w-0 grow">
					{label ?? t("new.lookup.searching")}
				</p>
				<span aria-hidden="true" className="shrink-0 tabular-nums text-white/60">
					{t("new.lookup.elapsed", { seconds })}
				</span>
			</div>
			<div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-white/10">
				<div className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-progress-slide" />
			</div>
			{seconds > USUAL_SECONDS && <p className="text-xs text-white/60">{t("new.lookup.slow")}</p>}
		</div>
	);
};
