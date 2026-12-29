import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { ClaudeProgress } from "./ClaudeProgress";

describe("ClaudeProgress", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("says that it takes longer than usual after a minute", () => {
		renderWithProviders(<ClaudeProgress startedAt={Date.now() - 50_000} />);
		expect(screen.getByRole("status")).toHaveTextContent("new.lookup.searching");
		expect(screen.queryByText("new.lookup.slow")).not.toBeInTheDocument();

		act(() => vi.advanceTimersByTime(12_000));

		expect(screen.getByText("new.lookup.slow")).toBeInTheDocument();
	});
});
