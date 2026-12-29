import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@/test/test-utils";
import { SessionExpansions } from "./SessionExpansions";

vi.mock("react-i18next", () => ({
	useTranslation: () => ({ t: (_: string, { names }: { names: string }) => `with ${names}` }),
}));

describe("SessionExpansions", () => {
	it("names every expansion that was played", () => {
		render(<SessionExpansions titles={["Seafarers", "Cities & Knights"]} />);

		expect(screen.getByText("with Seafarers, Cities & Knights")).toBeInTheDocument();
	});

	it("shows nothing for a session without expansions", () => {
		render(<SessionExpansions titles={[]} />);

		expect(screen.queryByText(/with/)).not.toBeInTheDocument();
	});
});
