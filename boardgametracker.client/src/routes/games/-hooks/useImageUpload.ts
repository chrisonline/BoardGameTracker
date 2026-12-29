import { skipToken, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { cutOutImageCall, loadImageCall } from "@/services/imageService";
import { toCoverFile } from "../-utils/coverFiles";
import { useGameForm } from "./useGameForm";

const sourceKey = (source: File | string) =>
	typeof source === "string" ? [source] : [source.name, source.size, source.lastModified];

const cutOut = async (source: File | string) => {
	const file = typeof source === "string" ? await loadImageCall(source) : source;
	const { image } = await cutOutImageCall(file);
	return image === null ? null : toCoverFile(image, "cover.png", "image/png");
};

export const useImageUpload = (initialImage?: string | null, initialPoster?: File) => {
	const { uploadImage } = useGameForm();
	const [original, setOriginal] = useState<File | undefined | null>(initialPoster);
	const [choice, setChoice] = useState<boolean>();

	const source = original === undefined ? initialImage : original;
	const removeBackground = choice ?? !!original;
	const cutOutQuery = useQuery({
		queryKey: ["cover-cutout", ...(source ? sourceKey(source) : [])],
		queryFn: source && removeBackground ? () => cutOut(source) : skipToken,
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
	});
	const poster = (removeBackground && source && cutOutQuery.data) || original;

	const setPoster = useCallback(
		(image: File | undefined | null) => setOriginal(image ?? (initialImage ? null : undefined)),
		[initialImage],
	);

	const uploadPoster = useCallback(async () => {
		if (poster) {
			return (await uploadImage({ type: 1, file: poster })) ?? null;
		}
		return poster === null ? null : (initialImage ?? null);
	}, [uploadImage, poster, initialImage]);

	return {
		original,
		poster,
		setPoster,
		uploadPoster,
		restore: initialImage && original !== undefined ? () => setOriginal(undefined) : undefined,
		background: source
			? {
					remove: removeBackground,
					setRemove: setChoice,
					isPending: cutOutQuery.isLoading,
					isFailed: removeBackground && cutOutQuery.isError,
					isUnchanged: removeBackground && cutOutQuery.data === null,
				}
			: null,
	};
};

export type CoverBackground = NonNullable<ReturnType<typeof useImageUpload>["background"]>;
