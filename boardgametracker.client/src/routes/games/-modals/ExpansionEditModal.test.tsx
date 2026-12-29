import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Expansion } from "@/models";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/test-utils";

const mocks = vi.hoisted(() => ({
	search: vi.fn(),
	details: vi.fn(),
	lookup: vi.fn(),
	save: vi.fn(),
	upload: vi.fn(),
	cutOut: vi.fn(),
}));

vi.mock("@/services/gameService", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/services/gameService")>()),
	searchBggCall: mocks.search,
	getBggDetailsCall: mocks.details,
	lookupGameCall: mocks.lookup,
	updateExpansionDetailsCall: mocks.save,
}));
vi.mock("@/services/imageService", () => ({ cutOutImageCall: mocks.cutOut }));
vi.mock("../-hooks/useGameForm", () => ({ useGameForm: () => ({ uploadImage: mocks.upload }) }));
vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

import { ExpansionEditModal } from "./ExpansionEditModal";

const expansion = { id: 7, gameId: 5, title: "CATAN – Seefahrer", bggId: null, image: null } as Expansion;

const renderModal = () => {
	const close = vi.fn();
	renderWithProviders(
		<ExpansionEditModal gameId={5} expansion={expansion} gameTitle="Catan" bggEnabled claudeEnabled close={close} />,
	);
	return close;
};

describe("ExpansionEditModal", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.search.mockResolvedValue([
			{
				bggId: 325,
				title: "CATAN: Seafarers",
				matchedTitle: null,
				yearPublished: 1997,
				image: null,
				isExpansion: true,
			},
		]);
		mocks.details.mockResolvedValue({ title: "CATAN: Seafarers", images: ["AQID"] });
		mocks.lookup.mockResolvedValue({ title: "Catan: Seefahrer", images: ["BAUG", "BwgJ"] });
		mocks.upload.mockResolvedValue("/images/cover/new.webp");
		mocks.cutOut.mockResolvedValue({ image: null });
	});

	it("offers pictures from both sources and saves the chosen one", async () => {
		const user = userEvent.setup();
		const close = renderModal();

		await user.click(screen.getByRole("button", { name: "update.refresh.bgg" }));
		expect(mocks.search.mock.calls[0][0]).toBe("CATAN Seefahrer");
		await user.click(await screen.findByRole("button", { name: /Seafarers/ }));
		await screen.findByText("new.sources.covers-bgg");
		await user.click(screen.getByRole("button", { name: "update.refresh.claude" }));
		await screen.findByText("new.sources.covers-claude");
		expect(mocks.lookup.mock.calls[0][2]).toBe("Catan");

		await user.click(screen.getAllByRole("button", { name: "new.lookup.cover" })[2]);
		await user.click(screen.getAllByRole("button", { name: "expansions.edit.use-title" })[1]);
		await waitFor(() => expect(screen.getByRole("button", { name: "update.save" })).toBeEnabled());
		await user.click(screen.getByRole("button", { name: "update.save" }));

		await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
		expect(mocks.upload.mock.calls[0][0].file.name).toBe("claude-2.webp");
		expect(mocks.save).toHaveBeenCalledWith(5, 7, "Catan: Seefahrer", "/images/cover/new.webp");
	});

	it("can change only the title", async () => {
		const user = userEvent.setup();
		const close = renderModal();
		const input = screen.getByRole("textbox", { name: "expansions.manual.placeholder" });
		await user.clear(input);
		await user.type(input, "Seefahrer");
		await user.click(screen.getByRole("button", { name: "update.save" }));

		await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
		expect(mocks.save).toHaveBeenCalledWith(5, 7, "Seefahrer", null);
	});
});
