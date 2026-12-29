import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Expansion, ExpansionLink } from "@/models";
import { renderWithProviders, screen, userEvent, waitFor, within } from "@/test/test-utils";

const mocks = vi.hoisted(() => ({
	saveExpansions: vi.fn(),
	extra: [] as ExpansionLink[],
}));

const link = vi.hoisted(() => (id: number, value: string) => ({
	id,
	value,
	original: value,
	names: [value],
	yearPublished: null,
	image: null,
}));

const owned = (...bggIds: number[]) =>
	bggIds.map((bggId) => ({ id: bggId, bggId, title: `CATAN ${bggId}` }) as Expansion);

vi.mock("../-hooks/useExpansionSelectorModal", () => ({
	useExpansionSelectorModal: () => ({
		expansions: [link(11, "Base expansion"), link(22, "Second expansion"), link(33, "Third expansion"), ...mocks.extra],
		isLoading: false,
		isPending: false,
		saveExpansions: mocks.saveExpansions,
	}),
}));

vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

import { ExpansionSelectorModal } from "./ExpansionSelectorModal";

describe("ExpansionSelectorModal", () => {
	beforeEach(() => {
		mocks.extra = [];
		mocks.saveExpansions.mockReset().mockResolvedValue([]);
	});

	it("shows each tick and saves every selected expansion, not only the last click", async () => {
		const user = userEvent.setup();
		const close = vi.fn();
		renderWithProviders(<ExpansionSelectorModal open close={close} gameId={5} gameTitle="Catan" owned={owned(11)} />);

		await user.click(screen.getByRole("checkbox", { name: "Second expansion" }));
		await user.click(screen.getByRole("checkbox", { name: "Third expansion" }));

		expect(screen.getByRole("checkbox", { name: "Base expansion" })).toBeChecked();
		expect(screen.getByRole("checkbox", { name: "Second expansion" })).toBeChecked();
		expect(screen.getByRole("checkbox", { name: "Third expansion" })).toBeChecked();

		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(mocks.saveExpansions).toHaveBeenCalledWith({ gameId: 5, expansionBggIds: [11, 22, 33], choices: [] });
	});

	it("puts cancel on the left and update on the right of the footer", () => {
		renderWithProviders(<ExpansionSelectorModal open close={vi.fn()} gameId={5} gameTitle="Catan" owned={owned()} />);

		const footer = document.querySelector("[data-slot='dialog-footer']") as HTMLElement;
		const buttons = within(footer).getAllByRole("button");
		expect(buttons.map((button) => button.textContent)).toEqual(["common:cancel", "expansions.update"]);
		expect(buttons[1]).toHaveClass("bg-primary/60");
	});

	it("closes from cancel without saving", async () => {
		const user = userEvent.setup();
		const close = vi.fn();
		renderWithProviders(<ExpansionSelectorModal open close={close} gameId={5} gameTitle="Catan" owned={owned()} />);

		await user.click(screen.getByRole("button", { name: "common:cancel" }));

		expect(close).toHaveBeenCalledTimes(1);
		expect(mocks.saveExpansions).not.toHaveBeenCalled();
	});

	it("closes after the update is saved", async () => {
		const user = userEvent.setup();
		const close = vi.fn();
		renderWithProviders(<ExpansionSelectorModal open close={close} gameId={5} gameTitle="Catan" owned={owned(11)} />);

		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(mocks.saveExpansions).toHaveBeenCalledWith({ gameId: 5, expansionBggIds: [11], choices: [] });
		await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
	});

	it("stays open with the selection when the save is refused", async () => {
		const user = userEvent.setup();
		const close = vi.fn();
		mocks.saveExpansions.mockRejectedValue({ kind: "server", status: 500, message: "Failed" });
		renderWithProviders(<ExpansionSelectorModal open close={close} gameId={5} gameTitle="Catan" owned={owned(11)} />);

		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		await waitFor(() => expect(mocks.saveExpansions).toHaveBeenCalled());
		expect(close).not.toHaveBeenCalled();
		expect(screen.getByRole("checkbox", { name: "Base expansion" })).toBeChecked();
	});

	it("unticks an expansion that was already linked", async () => {
		const user = userEvent.setup();
		renderWithProviders(
			<ExpansionSelectorModal open close={vi.fn()} gameId={5} gameTitle="Catan" owned={owned(11, 22)} />,
		);

		await user.click(screen.getByRole("checkbox", { name: "Base expansion" }));
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(screen.getByRole("checkbox", { name: "Base expansion" })).not.toBeChecked();
		expect(mocks.saveExpansions).toHaveBeenCalledWith({ gameId: 5, expansionBggIds: [22], choices: [] });
	});

	it("saves the local titles and links the expansions that were added by hand", async () => {
		const user = userEvent.setup();
		mocks.extra = [
			{ ...link(44, "Catan: Seefahrer"), original: "CATAN 44" },
			{ ...link(55, "Catan: Städte & Ritter"), original: "CATAN: Cities & Knights", manualId: 8 },
			{ ...link(66, "Catan: Händler"), original: "CATAN: Traders" },
		];
		renderWithProviders(
			<ExpansionSelectorModal open close={vi.fn()} gameId={5} gameTitle="Catan" owned={owned(44, 99)} />,
		);

		expect(screen.getByRole("checkbox", { name: "Catan: Städte & Ritter" })).toBeChecked();
		await user.click(screen.getByRole("checkbox", { name: "Catan: Händler" }));
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(mocks.saveExpansions).toHaveBeenCalledWith({
			gameId: 5,
			expansionBggIds: [99, 44, 55, 66],
			choices: [
				{ bggId: 44, title: "Catan: Seefahrer", expansionId: null },
				{ bggId: 55, title: null, expansionId: 8 },
				{ bggId: 66, title: "Catan: Händler", expansionId: null },
			],
		});
	});

	it("filters by any known name and keeps hidden ticks", async () => {
		const user = userEvent.setup();
		mocks.extra = [
			{ ...link(44, "Catan: Seefahrer"), names: ["CATAN: Seafarers"] },
			link(55, "Catan: Ritter"),
			link(66, "Catan: Händler"),
		];
		renderWithProviders(<ExpansionSelectorModal open close={vi.fn()} gameId={5} gameTitle="Catan" owned={owned(11)} />);

		await user.type(screen.getByRole("textbox", { name: "expansions.all.search" }), "seafarers catan");
		expect(screen.getAllByRole("checkbox")).toHaveLength(1);
		await user.click(screen.getByRole("checkbox", { name: "Catan: Seefahrer" }));
		await user.click(screen.getByRole("button", { name: "expansions.update" }));

		expect(mocks.saveExpansions).toHaveBeenCalledWith({ gameId: 5, expansionBggIds: [11, 44], choices: [] });
	});
});
