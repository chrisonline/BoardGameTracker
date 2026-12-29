import type { FC } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/test-utils";

const mocks = vi.hoisted(() => ({
	captured: {} as { config: { component: FC } },
	navigate: vi.fn(),
	lookup: vi.fn(),
	saveGame: vi.fn(),
	upload: vi.fn(),
	cutOut: vi.fn(),
	enabled: true,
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
		queryKey: ["settings", mocks.enabled],
		queryFn: () =>
			Promise.resolve({ gameLookupEnabled: mocks.enabled, changeDetectionStatus: { isConfigured: false } }),
	}),
}));

vi.mock("@/services/gameService", () => ({ lookupGameCall: mocks.lookup, saveGameCall: mocks.saveGame }));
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
	await user.click(screen.getByRole("button", { name: /new.lookup.search/ }));
	return user;
};

describe("Game lookup page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.enabled = true;
		mocks.lookup.mockResolvedValue(details);
		mocks.saveGame.mockResolvedValue({ id: 7 });
		mocks.upload.mockResolvedValue("/images/cover/a.webp");
		mocks.cutOut.mockResolvedValue({ image: null });
	});

	it("fills the form with the details and saves the chosen cover", async () => {
		const user = await search(" Cascadia ");

		expect(await screen.findByDisplayValue(details.title)).toBeInTheDocument();
		expect(mocks.lookup).toHaveBeenCalledWith("Cascadia", expect.any(String), undefined);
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
		expect(mocks.upload.mock.calls[0][0].file.name).toBe("cover-2.webp");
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

		await waitFor(() => expect(screen.getByRole("button", { name: /new.lookup.search/ })).toBeEnabled());
		expect(screen.getByDisplayValue("Cascadia")).toBeInTheDocument();
	});

	it("does not search without a title", async () => {
		await search("");

		expect(mocks.lookup).not.toHaveBeenCalled();
	});

	it("goes back to the choices when the lookup is off", async () => {
		mocks.enabled = false;
		renderPage();

		expect(await screen.findByText("redirect /games/add")).toBeInTheDocument();
	});
});
