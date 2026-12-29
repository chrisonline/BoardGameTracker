import type { CutOutImage, ImageUpload } from "@/models";
import { axiosInstance } from "../utils/axiosInstance";

const domain = "image";

export const uploadImageCall = async (data: ImageUpload): Promise<string> => {
	const formData = new FormData();
	if (data.file) {
		formData.append("file", data.file);
	}
	formData.append("type", data.type.toString());

	const response = await axiosInstance.post<string>(domain, formData, {
		headers: { "Content-Type": "multipart/form-data" },
	});

	return response.data;
};

export const loadImageCall = async (url: string): Promise<File> => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Image request failed with status ${response.status}`);
	}
	return new File([await response.blob()], "cover");
};

export const cutOutImageCall = async (file: File): Promise<CutOutImage> => {
	const formData = new FormData();
	formData.append("file", file);

	const response = await axiosInstance.post<CutOutImage>(`${domain}/cutout`, formData, {
		headers: { "Content-Type": "multipart/form-data" },
	});

	return response.data;
};
