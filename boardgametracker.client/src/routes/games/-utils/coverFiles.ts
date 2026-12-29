export const toCoverFiles = (images: string[]): File[] =>
	images.map((image, index) => {
		const bytes = Uint8Array.from(atob(image), (character) => character.charCodeAt(0));
		return new File([bytes], `cover-${index + 1}.webp`, { type: "image/webp" });
	});
