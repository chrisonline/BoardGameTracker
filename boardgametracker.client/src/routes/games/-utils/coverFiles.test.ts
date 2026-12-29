import { describe, expect, it } from "vitest";
import { toCoverFiles } from "./coverFiles";

describe("toCoverFiles", () => {
	it("turns base64 images into webp files", async () => {
		const [first, second] = toCoverFiles(["AQID", "/w=="]);

		expect(first.name).toBe("cover-1.webp");
		expect(first.type).toBe("image/webp");
		expect(first.size).toBe(3);
		expect(second.name).toBe("cover-2.webp");
		expect(second.size).toBe(1);
	});
});
