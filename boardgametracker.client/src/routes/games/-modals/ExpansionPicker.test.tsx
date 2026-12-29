import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Game } from "@/models";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/test-utils";

const mocks = vi.hoisted(() => ({
	describe: vi.fn(),
	save: vi.fn(),
	list: vi.fn(),
	bgg: vi.fn(),
	add: vi.fn(),
	upload: vi.fn(),
}));

vi.mock("@/services/gameService", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/services/gameService")>()),
	lookupExpansionsCall: mocks.list,
	getGameExpansionsCall: mocks.bgg,
	describeExpansionsCall: mocks.describe,
	addManualExpansionCall: mocks.add,
	saveGameExpansionCall: mocks.save,
}));
vi.mock("@/services/imageService", () => ({ uploadImageCall: mocks.upload }));
vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

import { ExpansionPicker } from "./ExpansionPicker";

const renderPicker = (bggId: number | null, bggEnabled: boolean, lookupEnabled: boolean) => {
	const close = vi.fn();
	const game = {
		id: 5,
		title: "Everdell",
		bggId,
		expansions: [{ id: 3, bggId: null, title: "Pearlbrook" }],
	} as unknown as Game;
	renderWithProviders(
		<ExpansionPicker game={game} bggEnabled={bggEnabled} lookupEnabled={lookupEnabled} close={close} />,
	);
	return close;
};

describe("ExpansionPicker", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.list.mockResolvedValue([
			{ title: "Everdell: Pearlbrook", yearPublished: 2019, image: null },
			{ title: "Everdell: Newleaf", yearPublished: 2022, image: "AQID" },
			{ title: "Everdell: Mistwood", yearPublished: 2022, image: null },
		]);
		mocks.bgg.mockResolvedValue([{ bggId: 7, title: "Everdell: Bellfaire" }]);
		mocks.describe.mockResolvedValue([
			{
				bggId: 7,
				localTitle: "Everdell: Bellfaire",
				names: ["Everdell: Bellfaire", "Pearlbrook"],
				yearPublished: 2020,
				image: null,
			},
		]);
		mocks.upload.mockResolvedValue("/images/cover/a.webp");
		mocks.add.mockResolvedValue({});
	});

	it("lists everything Claude finds and adds the ticked ones with their picture", async () => {
		const user = userEvent.setup();
		const close = renderPicker(null, true, true);

		expect(await screen.findByRole("checkbox", { name: /Pearlbrook/ })).toBeDisabled();
		await user.click(screen.getByRole("checkbox", { name: /Newleaf/ }));
		await user.click(screen.getByRole("checkbox", { name: /Mistwood/ }));
		await user.click(screen.getByRole("button", { name: /expansions.all.add/ }));

		await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
		expect(mocks.add.mock.calls).toEqual([
			[5, "Everdell: Newleaf", "/images/cover/a.webp"],
			[5, "Everdell: Mistwood", null],
		]);
	});

	it("starts with BGG for a linked game and can switch to Claude", async () => {
		const user = userEvent.setup();
		renderPicker(1, true, true);

		expect(await screen.findByRole("checkbox", { name: "Everdell: Bellfaire" })).toBeInTheDocument();
		expect(await screen.findByText(/2020 · expansions.all.will-link/)).toBeInTheDocument();
		expect(screen.getByRole("checkbox", { name: "Everdell: Bellfaire" })).toBeChecked();
		expect(mocks.list).not.toHaveBeenCalled();
		await user.click(screen.getByRole("button", { name: "expansions.all.use-claude" }));

		expect(await screen.findByRole("checkbox", { name: /Newleaf/ })).toBeInTheDocument();
	});

	it("explains what is missing when the game is not linked to BGG", async () => {
		renderPicker(null, true, false);

		expect(await screen.findByText("expansions.all.not-linked")).toBeInTheDocument();
		expect(mocks.bgg).not.toHaveBeenCalled();
	});

	it("offers another try when Claude fails", async () => {
		const user = userEvent.setup();
		mocks.list.mockRejectedValueOnce(new Error("down"));
		renderPicker(null, false, true);

		await user.click(await screen.findByRole("button", { name: "common:try-again" }));

		expect(await screen.findByRole("checkbox", { name: /Newleaf/ })).toBeInTheDocument();
	});

	it("takes the BGG cover for expansions Claude has no picture for", async () => {
		const user = userEvent.setup();
		mocks.bgg.mockResolvedValue([{ bggId: 9, title: "Everdell: Mistwood" }]);
		mocks.describe.mockResolvedValue([]);
		mocks.save.mockResolvedValue([]);
		const close = renderPicker(1, true, true);

		await user.click(await screen.findByRole("button", { name: "expansions.all.use-claude" }));
		await user.click(await screen.findByRole("checkbox", { name: /Newleaf/ }));
		await user.click(screen.getByRole("checkbox", { name: /Mistwood/ }));
		await user.click(screen.getByRole("button", { name: /expansions.all.add/ }));

		await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
		expect(mocks.save.mock.calls[0][0]).toEqual({
			gameId: 5,
			expansionBggIds: [9],
			choices: [{ bggId: 9, title: "Everdell: Mistwood", expansionId: null }],
		});
		expect(mocks.add.mock.calls).toEqual([[5, "Everdell: Newleaf", "/images/cover/a.webp"]]);
	});
});
