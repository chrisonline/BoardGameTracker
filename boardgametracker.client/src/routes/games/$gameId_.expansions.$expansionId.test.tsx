import type { FC, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Expansion, type Game, GameState } from "@/models";
import { renderWithProviders, screen, userEvent, waitFor } from "@/test/test-utils";
import { noDetails } from "./-utils/gameSources";

const mocks = vi.hoisted(() => ({
	captured: {} as { config: { component: FC } },
	params: { gameId: 7, expansionId: 70 },
	navigate: vi.fn(),
	game: vi.fn(),
	sessions: vi.fn(),
	remove: vi.fn(),
	update: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
	createFileRoute: () => (config: { component: FC }) => {
		mocks.captured.config = config;
		return { ...config, useParams: () => mocks.params };
	},
	useNavigate: () => mocks.navigate,
	useCanGoBack: () => false,
	useRouter: () => ({ history: { back: vi.fn() } }),
	Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
vi.mock("@/utils/i18n", () => ({ default: { t: (key: string) => key } }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ canWrite: true }) }));
vi.mock("@/services/gameService", async (importOriginal) => ({
	...(await importOriginal<object>()),
	getGameCall: mocks.game,
	getGameSessionsCall: mocks.sessions,
	deleteExpansionCall: mocks.remove,
	updateExpansionCall: mocks.update,
}));
vi.mock("@/services/settingsService", async (importOriginal) => ({
	...(await importOriginal<object>()),
	getSettingsCall: () =>
		Promise.resolve({ currency: "€", dateFormat: "dd.MM.yyyy", uiLanguage: "de-DE", gameLookupEnabled: false }),
}));
vi.mock("@/components/BgtStorage/ExpansionStorageField", () => ({ ExpansionStorageField: () => null }));
vi.mock("./-components/RecentSessionsCard", () => ({
	RecentSessionsCard: ({ sessions }: { sessions: { id: number }[] }) => (
		<div data-testid="recent">{sessions.map(({ id }) => id).join()}</div>
	),
}));

await import("./$gameId_.expansions.$expansionId");

const expansion = {
	...noDetails,
	id: 70,
	title: "Seefahrer",
	description: "Inseln",
	yearPublished: 1997,
	designers: ["Klaus Teuber"],
	publishers: ["KOSMOS", "Mayfair", "Devir", "999 Games"],
	bggId: 325,
	image: null,
	state: GameState.Owned,
	buyingPrice: null,
	soldPrice: null,
	additionDate: null,
} as unknown as Expansion;
const game = { id: 7, title: "Catan", expansions: [expansion] } as unknown as Game;

const renderPage = () => {
	const Page = mocks.captured.config.component;
	renderWithProviders(<Page />);
};

describe("Expansion page", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.params = { gameId: 7, expansionId: 70 };
		mocks.game.mockResolvedValue(game);
		mocks.sessions.mockResolvedValue([
			{ id: 1, expansions: [{ id: 70 }] },
			{ id: 2, expansions: [] },
		]);
	});

	it("shows the details like a game, with designer, publishers and its own sessions", async () => {
		renderPage();

		expect(await screen.findByRole("heading", { level: 1, name: "Seefahrer" })).toBeInTheDocument();
		for (const text of ["1997", "Inseln", "Klaus Teuber", "KOSMOS", "Catan", "games:table.expansion-tag"]) {
			expect(screen.getAllByText(text).length).toBeGreaterThan(0);
		}
		expect(screen.queryByText("999 Games")).not.toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "facts.more-names" }));
		expect(screen.getByText("999 Games")).toBeInTheDocument();
		expect(await screen.findByTestId("recent")).toHaveTextContent(/^1$/);
	});

	it("deletes the expansion and returns to the base game", async () => {
		mocks.remove.mockResolvedValue(undefined);
		renderPage();
		await screen.findByRole("heading", { level: 1 });

		await userEvent.click(screen.getByRole("button", { name: /delete/i }));
		const dialog = await screen.findByRole("dialog");
		await userEvent.click(
			Array.from(dialog.querySelectorAll("button")).find((button) =>
				/delete/.test(button.textContent ?? ""),
			) as Element,
		);

		await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith(70, 7));
		expect(mocks.navigate).toHaveBeenCalledWith({ to: "/games/$gameId", params: { gameId: 7 } });
	});

	it("says so when the expansion does not exist", async () => {
		mocks.params = { gameId: 7, expansionId: 999 };
		renderPage();

		expect(await screen.findByText("expansions.not-found")).toBeInTheDocument();
	});
});
