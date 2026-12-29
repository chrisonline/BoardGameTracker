import type { FC } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent, waitFor, within } from "@/test/test-utils";

const mocks = vi.hoisted(() => ({
	captured: {} as { config: { component: FC } },
	navigate: vi.fn(),
	lookup: vi.fn(),
	saveGame: vi.fn(),
	upload: vi.fn(),
	cutOut: vi.fn(),
	enabled: true,
	bgg: false,
	language: "de-DE",
	searchBgg: vi.fn(),
	getBggDetails: vi.fn(),
	addWithBgg: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
	createFileRoute: () => (config: { component: FC }) => {
		mocks.captured.config = config;
		return config;
	},
	useNavigate: () => mocks.navigate,
	useRouter: () => ({ history: { back: vi.fn(), canGoBack: () => false } }),
	Navigate: ({ to }: { to: string }) => <div>redirect {to}</div>,
}));

vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ canWrite: true }) }));

vi.mock("@/hooks/useStorage", () => ({
	useStorageActions: () => ({ assignStorage: vi.fn(), isPending: false }),
}));

vi.mock("@/components/BgtStorage/StoragePicker", () => ({ StoragePicker: () => null }));

vi.mock("@/services/queries/settings", () => ({
	getSettings: () => ({
		queryKey: ["settings", mocks.enabled, mocks.bgg],
		queryFn: () =>
			Promise.resolve({
				bggStatus: { isConfigured: mocks.bgg },
				gameLookupEnabled: mocks.enabled,
				changeDetectionStatus: { isConfigured: false },
			}),
	}),
}));

vi.mock("@/services/gameService", () => ({
	lookupGameCall: mocks.lookup,
	saveGameCall: mocks.saveGame,
	searchBggCall: mocks.searchBgg,
	getBggDetailsCall: mocks.getBggDetails,
	addGameWithBggCall: mocks.addWithBgg,
}));
vi.mock("@/services/imageService", () => ({ uploadImageCall: mocks.upload, cutOutImageCall: mocks.cutOut }));

vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));

await import("./lookup");

const details = {
	title: "Cascadia – Im Herzen der Natur",
	description: "Ein Legespiel.",
	yearPublished: 2021,
	minPlayers: 1,
	maxPlayers: 4,
	minPlayTime: 30,
	maxPlayTime: 60,
	minAge: 10,
	images: ["AQID", "BAUGBw=="],
	bggId: null,
	rating: null,
	weight: null,
	designers: ["Randy Flynn"],
	publishers: ["KOSMOS"],
};

const hits = [
	{
		bggId: 295947,
		title: "Cascadia",
		matchedTitle: "Cascadia: Natur",
		yearPublished: 2021,
		image: null,
		isExpansion: false,
	},
	{
		bggId: 359438,
		title: "Cascadia: Landmarks",
		matchedTitle: null,
		yearPublished: 2023,
		image: null,
		isExpansion: true,
	},
];

const bggDetails = {
	...details,
	title: "Cascadia",
	description: "A tile game.",
	minAge: 12,
	images: ["CAk=", "CgsM"],
	bggId: 295947,
	rating: 7.9,
	weight: 1.8,
};

const renderPage = () => {
	const Component = mocks.captured.config.component;
	renderWithProviders(<Component />);
};

const search = async (title: string) => {
	const user = userEvent.setup();
	renderPage();
	if (title) {
		await user.type(await screen.findByLabelText(/new.manual.game-title.label/), title);
	}
	await user.click(screen.getByRole("button", { name: /new.search.button/ }));
	return user;
};

describe("Game lookup page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.enabled = true;
		mocks.bgg = false;
		mocks.searchBgg.mockResolvedValue(hits);
		mocks.getBggDetails.mockResolvedValue(bggDetails);
		mocks.addWithBgg.mockResolvedValue({ game: { id: 9 }, isExpansion: true });
		mocks.lookup.mockResolvedValue(details);
		mocks.saveGame.mockResolvedValue({ id: 7 });
		mocks.upload.mockResolvedValue("/images/cover/a.webp");
		mocks.cutOut.mockResolvedValue({ image: null });
	});

	it("fills the form with the details and saves the chosen cover", async () => {
		const user = await search(" Cascadia ");

		expect(await screen.findByDisplayValue(details.title)).toBeInTheDocument();
		expect(mocks.lookup).toHaveBeenCalledWith("Cascadia", expect.any(String), undefined, undefined);
		for (const value of [2021, 4, 30, 60, 10]) {
			expect(screen.getAllByDisplayValue(String(value)).length).toBeGreaterThan(0);
		}
		expect(mocks.saveGame).not.toHaveBeenCalled();

		const covers = screen.getAllByRole("button", { name: /new.lookup.cover/ });
		expect(covers).toHaveLength(2);
		expect(covers[0]).toHaveAttribute("aria-pressed", "true");
		await user.click(covers[1]);
		expect(covers[1]).toHaveAttribute("aria-pressed", "true");
		expect(await screen.findByText("new.background.unchanged")).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: /new.save/ }));

		await waitFor(() => expect(mocks.saveGame).toHaveBeenCalledTimes(1));
		expect(mocks.upload.mock.calls[0][0].file.name).toBe("claude-2.webp");
		expect(mocks.saveGame.mock.calls[0][0]).toMatchObject({
			title: details.title,
			yearPublished: 2021,
			minPlayers: 1,
			maxPlayers: 4,
			minAge: 10,
			image: "/images/cover/a.webp",
		});
		await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/games/7" }));
	});

	it("keeps the title so the search can be repeated after a failure", async () => {
		mocks.lookup.mockRejectedValue(new Error("down"));
		await search("Cascadia");

		await waitFor(() => expect(screen.getByRole("button", { name: /new.search.button/ })).toBeEnabled());
		expect(screen.getByDisplayValue("Cascadia")).toBeInTheDocument();
	});

	it("does not search without a title", async () => {
		await search("");

		expect(mocks.lookup).not.toHaveBeenCalled();
	});

	it("uses only BoardGameGeek when there is no Claude token", async () => {
		mocks.bgg = true;
		mocks.enabled = false;
		const user = await search("Cascadia");
		await user.click(await screen.findByRole("button", { name: /Cascadia: Natur/ }));

		expect(await screen.findByDisplayValue("A tile game.")).toBeInTheDocument();
		expect(mocks.lookup).not.toHaveBeenCalled();
		expect(screen.queryByText("new.sources.heading")).not.toBeInTheDocument();
		expect(screen.queryByText("new.sources.pending")).not.toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: /new.save/ }));

		await waitFor(() => expect(mocks.saveGame).toHaveBeenCalledTimes(1));
		expect(mocks.saveGame.mock.calls[0][0]).toMatchObject({
			title: "Cascadia",
			bggId: 295947,
			rating: 7.9,
			weight: 1.8,
			importBggDetails: true,
		});
	});

	it("combines both sources and lets the user mix them", async () => {
		mocks.bgg = true;
		let answer: (value: typeof details) => void = () => {};
		mocks.lookup.mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		const user = await search("Cascadia");
		await user.click(await screen.findByRole("button", { name: /Cascadia: Natur/ }));

		expect(await screen.findByText("new.sources.pending")).toBeInTheDocument();
		expect(mocks.lookup).toHaveBeenCalledWith("Cascadia: Natur", expect.any(String), undefined, undefined);
		expect(screen.getByDisplayValue("A tile game.")).toBeInTheDocument();
		answer(details);

		expect(await screen.findByText("new.sources.covers-claude")).toBeInTheDocument();
		expect(screen.getAllByRole("button", { name: /new.lookup.cover/ })).toHaveLength(4);
		const choice = (part: string, source: string) =>
			within(screen.getByRole("group", { name: `new.sources.${part}` })).getByRole("button", {
				name: `new.sources.${source}`,
			});
		expect(choice("details", "bgg")).toHaveAttribute("aria-pressed", "true");

		await user.click(choice("title", "claude"));
		await user.click(choice("description", "claude"));
		expect(screen.getByDisplayValue(details.title)).toBeInTheDocument();
		expect(screen.getByDisplayValue(details.description)).toBeInTheDocument();
		await user.click(choice("description", "bgg"));
		await user.click(choice("details", "claude"));
		expect(screen.getByDisplayValue("A tile game.")).toBeInTheDocument();
		await user.click(screen.getAllByRole("button", { name: /new.lookup.cover/ })[3]);
		await screen.findByText("new.background.unchanged");
		await user.click(screen.getByRole("button", { name: /new.save/ }));

		await waitFor(() => expect(mocks.saveGame).toHaveBeenCalledTimes(1));
		expect(mocks.upload.mock.calls[0][0].file.name).toBe("claude-2.webp");
		expect(mocks.saveGame.mock.calls[0][0]).toMatchObject({
			title: details.title,
			description: "A tile game.",
			minAge: 10,
			rating: 7.9,
			importBggDetails: true,
		});
	});

	it("keeps the BoardGameGeek details when Claude fails", async () => {
		mocks.bgg = true;
		mocks.lookup.mockRejectedValue(new Error("down"));
		const user = await search("Cascadia");
		await user.click(await screen.findByRole("button", { name: /Cascadia: Natur/ }));

		expect(await screen.findByDisplayValue("A tile game.")).toBeInTheDocument();
		await waitFor(() => expect(screen.queryByText("new.sources.pending")).not.toBeInTheDocument());
	});

	it("can skip BoardGameGeek and ask only Claude", async () => {
		mocks.bgg = true;
		mocks.searchBgg.mockResolvedValue([]);
		const user = await search("Cascadia");
		expect(await screen.findByText("new.search.empty")).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: /new.search.only-claude/ }));

		expect(await screen.findByDisplayValue(details.title)).toBeInTheDocument();
		expect(mocks.getBggDetails).not.toHaveBeenCalled();
	});

	it("adds an expansion through BoardGameGeek", async () => {
		mocks.bgg = true;
		const user = await search("Cascadia");
		await user.click(await screen.findByRole("button", { name: /Landmarks/ }));
		await user.click(await screen.findByRole("button", { name: /expansions.manual.add/ }));

		await waitFor(() => expect(mocks.addWithBgg).toHaveBeenCalledTimes(1));
		expect(mocks.addWithBgg.mock.calls[0][0]).toMatchObject({ bggId: "359438" });
		expect(mocks.lookup).not.toHaveBeenCalled();
	});

	it("goes back to the choices when the lookup is off", async () => {
		mocks.enabled = false;
		renderPage();

		expect(await screen.findByText("redirect /games/add")).toBeInTheDocument();
	});
});
