export const toCoverFile = (image: string, name: string, type: string): File => {
	const bytes = Uint8Array.from(atob(image), (character) => character.charCodeAt(0));
	return new File([bytes], name, { type });
};

export const toCoverFiles = (images: string[]): File[] =>
	images.map((image, index) => toCoverFile(image, `cover-${index + 1}.webp`, "image/webp"));
