import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Expansion, Game } from "@/models";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/test-utils";
import { noDetails } from "../-utils/gameSources";

const mocks = vi.hoisted(() => ({
	describe: vi.fn(),
	save: vi.fn(),
	list: vi.fn(),
	bgg: vi.fn(),
	add: vi.fn(),
	upload: vi.fn(),
	details: vi.fn(),
	update: vi.fn(),
}));

vi.mock("@/services/gameService", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/services/gameService")>()),
	lookupExpansionsCall: mocks.list,
	getGameExpansionsCall: mocks.bgg,
	describeExpansionsCall: mocks.describe,
	addManualExpansionCall: mocks.add,
	saveGameExpansionCall: mocks.save,
	getBggDetailsCall: mocks.details,
	updateExpansionDetailsCall: mocks.update,
}));
vi.mock("@/services/imageService", () => ({
	uploadImageCall: mocks.upload,
	cutOutImageCall: vi.fn().mockResolvedValue({ image: null }),
}));
vi.mock("../-hooks/useGameForm", () => ({ useGameForm: () => ({ uploadImage: mocks.upload }) }));
vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

import { ExpansionPicker } from "./ExpansionPicker";

const expansion = (id: number, title: string, bggId: number | null) =>
	({ ...noDetails, id, gameId: 5, title, bggId, image: null }) as Expansion;
const pearlbrook = expansion(3, "Pearlbrook", null);

const renderPicker = (bggId: number | null, bggEnabled: boolean, lookupEnabled: boolean) => {
	const close = vi.fn();
	const game = { id: 5, title: "Everdell", bggId, expansions: [pearlbrook] } as unknown as Game;
	renderWithProviders(
		<ExpansionPicker game={game} bggEnabled={bggEnabled} lookupEnabled={lookupEnabled} close={close} />,
	);
	return close;
};

const searchClaude = async (user: ReturnType<typeof userEvent.setup>) => {
	await user.click(await screen.findByRole("button", { name: "expansions.all.claude-search" }));
	await screen.findByRole("checkbox", { name: /Newleaf/ });
};

describe("ExpansionPicker", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.list.mockResolvedValue([
			{ title: "Everdell: Pearlbrook", yearPublished: 2019, image: null },
			{ title: "Everdell: Newleaf", yearPublished: 2022, image: "AQID" },
			{ title: "Everdell: Mistwood", yearPublished: 2022, image: null },
		]);
		mocks.bgg.mockResolvedValue([
			{ bggId: 7, title: "Everdell: Bellfaire" },
			{ bggId: 9, title: "Everdell: Mistwood" },
		]);
		mocks.describe.mockResolvedValue([]);
		mocks.upload.mockResolvedValue("/images/cover/a.webp");
		mocks.add.mockImplementation(async (_gameId: number, title: string) => expansion(20, title, null));
		mocks.save.mockResolvedValue([
			pearlbrook,
			expansion(10, "Everdell: Bellfaire", 7),
			expansion(11, "Everdell: Mistwood", 9),
		]);
		mocks.details.mockResolvedValue({
			...noDetails,
			title: "Everdell: Bellfaire",
			description: "English text",
			yearPublished: 2020,
			minPlayers: 1,
			maxPlayers: 6,
			bggId: 7,
			images: ["AQID"],
		});
		mocks.update.mockResolvedValue({});
	});

	it("asks Claude only on click and keeps the ticks when the source changes", async () => {
		const user = userEvent.setup();
		renderPicker(1, true, true);

		await user.click(await screen.findByRole("checkbox", { name: "Everdell: Mistwood" }));
		await user.click(screen.getByRole("button", { name: "Claude" }));
		expect(mocks.list).not.toHaveBeenCalled();
		await searchClaude(user);

		expect(screen.getByRole("checkbox", { name: /Pearlbrook/ })).toBeDisabled();
		expect(screen.getByRole("checkbox", { name: /Mistwood/ })).toBeChecked();
		await user.click(screen.getByRole("checkbox", { name: /Newleaf/ }));
		await user.click(screen.getByRole("button", { name: "BoardGameGeek" }));
		expect(screen.getByRole("checkbox", { name: "Everdell: Mistwood" })).toBeChecked();
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		await waitFor(() => expect(mocks.add).toHaveBeenCalledTimes(1));
		expect(mocks.save.mock.calls[0][0]).toEqual({ gameId: 5, expansionBggIds: [9], choices: [] });
		expect(mocks.add).toHaveBeenCalledWith(5, "Everdell: Newleaf", "/images/cover/a.webp", {
			...noDetails,
			yearPublished: 2022,
		});
	});

	it("asks for every new expansion what to use", async () => {
		const user = userEvent.setup();
		const close = renderPicker(1, true, true);

		await user.click(await screen.findByRole("checkbox", { name: "Everdell: Bellfaire" }));
		await user.click(screen.getByRole("checkbox", { name: "Everdell: Mistwood" }));
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		await screen.findByText("new.sources.covers-bgg");
		expect(screen.getByRole("heading", { name: /Bellfaire/ })).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "new.lookup.cover" }));
		for (const button of screen.getAllByRole("button", { name: "new.sources.bgg" }).slice(1)) {
			await user.click(button);
		}
		await waitFor(() => expect(screen.getByRole("button", { name: "expansions.review.apply" })).toBeEnabled());
		await user.click(screen.getByRole("button", { name: "expansions.review.apply" }));

		expect(await screen.findByRole("heading", { name: /Mistwood/ })).toBeInTheDocument();
		expect(mocks.update).toHaveBeenCalledWith(
			5,
			10,
			expect.objectContaining({
				title: "Everdell: Bellfaire",
				description: "English text",
				yearPublished: 2020,
				minPlayers: 1,
				maxPlayers: 6,
				bggId: 7,
				image: "/images/cover/a.webp",
			}),
		);
		expect(close).not.toHaveBeenCalled();
		await user.click(screen.getByRole("button", { name: "expansions.review.skip" }));

		expect(close).toHaveBeenCalledTimes(1);
		expect(mocks.update).toHaveBeenCalledTimes(1);
	});

	it("starts with Claude when the game is not linked and offers its picture again", async () => {
		const user = userEvent.setup();
		renderPicker(null, true, true);

		expect(screen.getByRole("button", { name: "expansions.update" })).toBeDisabled();
		await searchClaude(user);
		await user.click(screen.getByRole("checkbox", { name: /Newleaf/ }));
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(await screen.findByText("new.sources.covers-claude")).toBeInTheDocument();
		expect(mocks.save).not.toHaveBeenCalled();
		expect(mocks.details).not.toHaveBeenCalled();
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

		await user.click(await screen.findByRole("button", { name: "expansions.all.claude-search" }));
		await user.click(await screen.findByRole("button", { name: "common:try-again" }));

		expect(await screen.findByRole("checkbox", { name: /Newleaf/ })).toBeInTheDocument();
	});
});
