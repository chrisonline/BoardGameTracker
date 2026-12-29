import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import BgtButton from "@/components/BgtButton/BgtButton";
import { BgtImageSelector, BgtSimpleInputField } from "@/components/BgtForm";
import { BgtText } from "@/components/BgtText/BgtText";
import type { GameDetails, GameLookup } from "@/models/Games/GameLookup";
import { useToasts } from "@/routes/-hooks/useToasts";
import { apiErrorMessage } from "@/utils/errorUtils";
import { useImageUpload } from "../-hooks/useImageUpload";
import { toCoverFiles } from "../-utils/coverFiles";
import { toGameDetails } from "../-utils/gameSources";
import { CoverBackgroundSwitch } from "./CoverBackgroundSwitch";
import { CoverPicker } from "./CoverPicker";

interface Props {
	found: GameLookup;
	onAdd: (title: string, image: string | null, details?: GameDetails) => Promise<boolean>;
	onClose: () => void;
}

export const ExpansionReview = ({ found, onAdd, onClose }: Props) => {
	const { t } = useTranslation(["game", "common"]);
	const { errorToast } = useToasts();
	const covers = useMemo(() => toCoverFiles(found.images), [found]);
	const { original, poster, setPoster, uploadPoster, background } = useImageUpload(null, covers[0]);
	const [title, setTitle] = useState(found.title.slice(0, 200));
	const [saving, setSaving] = useState(false);

	const add = async () => {
		setSaving(true);
		try {
			if (await onAdd(title.trim(), await uploadPoster(), toGameDetails(found))) {
				onClose();
			}
		} catch (error) {
			errorToast(apiErrorMessage(error, "expansions:manual.failed"));
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="flex flex-col gap-3">
			<BgtText size="2" color="gray">
				{t("expansions.lookup.check")}
			</BgtText>
			<BgtSimpleInputField
				type="text"
				value={title}
				ariaLabel={t("expansions.manual.placeholder")}
				onChange={(event) => setTitle(event.target.value)}
				disabled={saving}
			/>
			<BgtImageSelector image={poster} setImage={setPoster} title={title} />
			{covers.length > 1 && <CoverPicker covers={covers} selected={original} onSelect={setPoster} disabled={saving} />}
			{background && <CoverBackgroundSwitch background={background} disabled={saving} />}
			<div className="flex gap-2">
				<BgtButton type="button" variant="cancel" onClick={onClose} disabled={saving}>
					{t("common:cancel")}
				</BgtButton>
				<BgtButton
					type="button"
					variant="primary"
					className="flex-1"
					onClick={add}
					disabled={saving || background?.isPending || !title.trim()}
				>
					{t("expansions.manual.add")}
				</BgtButton>
			</div>
		</div>
	);
};
