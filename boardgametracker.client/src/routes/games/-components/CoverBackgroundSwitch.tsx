import { useTranslation } from "react-i18next";
import { BgtSimpleSwitch } from "@/components/BgtForm";
import type { CoverBackground } from "../-hooks/useImageUpload";

interface Props {
	background: CoverBackground;
	disabled: boolean;
}

const statusKey = ({ isPending, isFailed, isUnchanged }: CoverBackground) => {
	if (isPending) return "new.background.pending";
	if (isFailed) return "new.background.failed";
	return isUnchanged ? "new.background.unchanged" : null;
};

export const CoverBackgroundSwitch = ({ background, disabled }: Props) => {
	const { t } = useTranslation("game");
	const status = statusKey(background);

	return (
		<div className="flex flex-col gap-1">
			<BgtSimpleSwitch
				label={t("new.background.label")}
				value={background.remove}
				onChange={background.setRemove}
				disabled={disabled}
			/>
			{status && (
				<p role="status" className="text-sm text-cancel">
					{t(status)}
				</p>
			)}
		</div>
	);
};
