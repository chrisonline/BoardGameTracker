import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { BoxOrientation, type Expansion, GameState, StorageLayout } from "@/models";
import { noDetails } from "@/routes/games/-utils/gameSources";
import { renderWithProviders, screen, userEvent, waitFor, within } from "@/test/test-utils";
import { ExpansionsDialog } from "./ExpansionsDialog";

vi.mock("@tanstack/react-router", () => ({
	Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
vi.mock("@/hooks/useStorage", () => ({
	useStorageData: () => ({
		nodes: [
			{
				id: 5,
				name: "Kallax",
				locationId: 1,
				parentId: null,
				layout: StorageLayout.Free,
				rows: null,
				columns: null,
				row: null,
				column: null,
			},
		],
		locations: [{ id: 1, name: "Home", playCount: 0, gameNightCount: 0, storedCount: 0, lastPlayed: null }],
	}),
	useStorageActions: () => ({ assignStorage: vi.fn(), isPending: false }),
}));

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), cutOut: vi.fn(), upload: vi.fn() }));

vi.mock("@/services/gameService", () => ({ lookupGameCall: mocks.lookup }));
vi.mock("@/services/imageService", () => ({ cutOutImageCall: mocks.cutOut }));
vi.mock("../-hooks/useGameForm", () => ({ useGameForm: () => ({ uploadImage: mocks.upload }) }));
vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

vi.mock("@/components/BgtStorage/StoragePicker", () => ({ StoragePicker: () => null }));

const expansion = (id: number, title: string, overrides: Partial<Expansion> = {}): Expansion => ({
	...noDetails,
	id,
	title,
	bggId: 100 + id,
	gameId: 9,
	image: null,
	state: GameState.Owned,
	buyingPrice: null,
	soldPrice: null,
	additionDate: null,
	storedAtLocationId: null,
	storageLocationId: null,
	storagePosition: 0,
	boxOrientation: BoxOrientation.Front,
	...overrides,
});

const renderDialog = (overrides: Partial<Parameters<typeof ExpansionsDialog>[0]> = {}) => {
	const props = {
		gameTitle: "Everdell",
		gamePlace: null,
		gamePrice: 45,
		currency: "EUR",
		gameId: 5,
		onUpdateExpansion: vi.fn(),
		expansions: [
			expansion(1, "Pearlbrook", { buyingPrice: 28 }),
			expansion(2, "Homebrew", { bggId: null, state: GameState.Wanted, buyingPrice: 10 }),
		],
		open: true,
		close: vi.fn(),
		canWrite: true,
		bggEnabled: true,
		lookupEnabled: false,
		onAddExpansion: vi.fn(),
		onAddManualExpansion: vi.fn(() => Promise.resolve(true)),
		onDeleteExpansion: vi.fn(),
		...overrides,
	};
	renderWithProviders(<ExpansionsDialog {...props} />);
	return props;
};

const footer = () => document.querySelector("[data-slot='dialog-footer']") as HTMLElement;
const footerLabels = () =>
	within(footer())
		.getAllByRole("button")
		.map((button) => button.textContent);

describe("ExpansionsDialog", () => {
	it("puts close on the left and add on the right when the user can write and bgg is enabled", () => {
		renderDialog();

		expect(footerLabels()).toEqual(["common:close", "expansions.add"]);
		expect(within(footer()).getByRole("button", { name: "expansions.add" })).toHaveClass("bg-primary/60");
	});

	it("only shows close when bgg is disabled", () => {
		renderDialog({ bggEnabled: false });

		expect(footerLabels()).toEqual(["common:close"]);
	});

	it("only shows close when the user cannot write", () => {
		renderDialog({ canWrite: false });

		expect(footerLabels()).toEqual(["common:close"]);
	});

	it("closes from the footer", async () => {
		const user = userEvent.setup();
		const { close } = renderDialog();

		await user.click(within(footer()).getByRole("button", { name: "common:close" }));

		expect(close).toHaveBeenCalledTimes(1);
	});

	it("starts adding an expansion from the footer", async () => {
		const user = userEvent.setup();
		const { onAddExpansion } = renderDialog();

		await user.click(within(footer()).getByRole("button", { name: "expansions.add" }));

		expect(onAddExpansion).toHaveBeenCalledTimes(1);
	});

	it("lists the expansions and marks the manual one", () => {
		renderDialog();

		expect(screen.getByText("expansions.title (2)")).toBeInTheDocument();
		expect(screen.getByText("Pearlbrook")).toBeInTheDocument();
		expect(screen.getByText("Homebrew")).toBeInTheDocument();
		expect(screen.getAllByText("expansions.manual.badge")).toHaveLength(1);
	});

	it("adds a manual expansion with the trimmed title", async () => {
		const user = userEvent.setup();
		const { onAddManualExpansion } = renderDialog();

		const input = screen.getByRole("textbox", { name: "expansions.manual.placeholder" });
		await user.type(input, "  Spirecrest  ");
		await user.click(screen.getByRole("button", { name: "expansions.manual.add" }));

		expect(onAddManualExpansion).toHaveBeenCalledWith("Spirecrest", null);
		await waitFor(() => expect(input).toHaveValue(""));
	});

	it("sums the base game and the owned expansions", () => {
		renderDialog();

		const prices = screen.getByText("expansions.prices.base").closest("dl") as HTMLElement;
		expect(within(prices).getByText(/45/)).toBeInTheDocument();
		expect(within(prices).getByText(/28/)).toBeInTheDocument();
		expect(within(prices).getByText(/73/)).toBeInTheDocument();
	});

	it("saves a new price when the field loses focus", async () => {
		const user = userEvent.setup();
		const { onUpdateExpansion } = renderDialog();

		const price = screen.getByRole("textbox", { name: "price.label: Pearlbrook" });
		await user.clear(price);
		await user.type(price, "31,5");
		await user.tab();

		expect(onUpdateExpansion).toHaveBeenCalledWith(expect.objectContaining({ id: 1, buyingPrice: 31.5 }));
	});

	it("does not save when the price did not change", async () => {
		const user = userEvent.setup();
		const { onUpdateExpansion } = renderDialog();

		await user.click(screen.getByRole("textbox", { name: "price.label: Pearlbrook" }));
		await user.tab();

		expect(onUpdateExpansion).not.toHaveBeenCalled();
	});

	it("asks for the sold price only for a sold expansion", () => {
		renderDialog({ expansions: [expansion(1, "Pearlbrook", { state: GameState.Sold, soldPrice: 12 })] });

		expect(screen.getByRole("textbox", { name: "update.sold-price.label: Pearlbrook" })).toHaveValue("12");
	});

	it("says where the base game is stored", () => {
		renderDialog({ gamePlace: { locationId: 1, storageLocationId: 5 } });

		expect(screen.getByText("expansions.description expansions.base-stored")).toBeInTheDocument();
	});

	it("does not mention the base game's place when it has none", () => {
		renderDialog();

		expect(screen.queryByText(/expansions\.base-stored/)).not.toBeInTheDocument();
	});

	it("gives every expansion that can be stored its own storage switch", () => {
		renderDialog();

		const pearlbrook = screen.getByRole("group", { name: "storage:picker.label: Pearlbrook" });
		expect(within(pearlbrook).getByRole("switch", { name: "storage.in-base-box" })).toBeChecked();
		expect(screen.getByText("storage.only-owned")).toBeInTheDocument();
	});

	it("shows a reader the state and price as text, without fields or delete buttons", () => {
		renderDialog({
			canWrite: false,
			expansions: [expansion(1, "Pearlbrook", { state: GameState.Sold, buyingPrice: 28, soldPrice: 12 })],
		});

		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
		expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /common:delete.button/ })).not.toBeInTheDocument();
		expect(screen.getByText("game:state.sold")).toBeInTheDocument();
		expect(screen.getByText("€28")).toBeInTheDocument();
		expect(screen.getByText("€12")).toBeInTheDocument();
	});

	it("shows a reader where each expansion is stored", () => {
		renderDialog({
			canWrite: false,
			expansions: [
				expansion(1, "Pearlbrook"),
				expansion(2, "Spirecrest", { storedAtLocationId: 1, storageLocationId: 5 }),
			],
		});

		expect(screen.queryByRole("switch")).not.toBeInTheDocument();
		expect(screen.getByText("storage:place.with-base")).toBeInTheDocument();
		expect(screen.getByText("Home › Kallax")).toBeInTheDocument();
	});

	describe("with the Claude lookup", () => {
		const found = { ...noDetails, yearPublished: 2019, title: "Everdell: Pearlbrook", images: ["AQID", "BAUG"] };

		const search = async () => {
			const user = userEvent.setup();
			const props = renderDialog({ lookupEnabled: true });
			await user.type(screen.getByRole("textbox", { name: "expansions.manual.placeholder" }), " Pearlbrook ");
			await user.click(screen.getByRole("button", { name: "expansions.lookup.search" }));
			return { user, ...props };
		};

		it("is only offered when it is set up", () => {
			renderDialog();

			expect(screen.queryByRole("button", { name: "expansions.lookup.search" })).not.toBeInTheDocument();
		});

		it("searches within the game and adds the checked title with the cut-out cover", async () => {
			mocks.lookup.mockResolvedValue(found);
			mocks.cutOut.mockResolvedValue({ image: "AQID" });
			mocks.upload.mockResolvedValue("/images/cover/pearlbrook.webp");
			const { user, onAddManualExpansion } = await search();

			expect(await screen.findByDisplayValue(found.title)).toBeInTheDocument();
			expect(mocks.lookup).toHaveBeenCalledWith("Pearlbrook", expect.any(String), "Everdell", undefined);
			expect(screen.getAllByRole("button", { name: "new.lookup.cover" })).toHaveLength(2);
			const add = screen.getByRole("button", { name: "expansions.manual.add" });
			await waitFor(() => expect(add).toBeEnabled());
			await user.click(add);

			await waitFor(() =>
				expect(onAddManualExpansion).toHaveBeenCalledWith(found.title, "/images/cover/pearlbrook.webp", {
					...noDetails,
					yearPublished: 2019,
				}),
			);
			expect(mocks.upload.mock.calls[0][0].file.name).toBe("cover.png");
			expect(await screen.findByRole("button", { name: "expansions.lookup.search" })).toBeInTheDocument();
		});

		it("keeps the name after a failed search so it can still be added", async () => {
			mocks.lookup.mockRejectedValue(new Error("down"));
			await search();

			await waitFor(() => expect(screen.getByRole("button", { name: "expansions.manual.add" })).toBeEnabled());
			expect(screen.getByRole("textbox", { name: "expansions.manual.placeholder" })).toHaveValue(" Pearlbrook ");
		});
	});
});
