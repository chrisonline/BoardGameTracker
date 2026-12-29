import { expect, type Page } from "@playwright/test";
import { expected } from "./seedData";

export const gameLinks = (page: Page) => page.getByRole("main").getByRole("link");

export const expectGames = async (page: Page, titles: string[]) => {
	await expect(gameLinks(page)).toHaveCount(titles.length);
	if (titles.length > 0) await expect(gameLinks(page)).toContainText(titles);
};

export const inTitleOrder = (titles: string[]) => [...titles].sort((a, b) => a.localeCompare(b));

export const gameLink = (page: Page, title: string) => page.getByRole("link", { name: new RegExp(`^${title} `) });

export const pick = async (page: Page, combobox: string, option: string) => {
	await page.getByRole("combobox", { name: combobox, exact: true }).click();
	await page.getByRole("option", { name: option, exact: true }).click();
};

export const openFilters = async (page: Page) => {
	await page.getByRole("button", { name: /^Filters/ }).click();
	return page.getByRole("dialog", { name: "Filters" });
};

export const pickFilter = async (page: Page, filter: string, option: string) => {
	const panel = await openFilters(page);
	const choices = panel.getByRole("group", { name: filter, exact: true });
	if ((await choices.count()) > 0) await choices.getByRole("button", { name: option, exact: true }).click();
	else await pick(page, filter, option);
	await panel.getByRole("button", { name: /^Show/ }).click();
	await expect(panel).toBeHidden();
};

export const openGames = async (page: Page) => {
	await page.goto("/games");
	await expect(page.getByText(`${expected.gameCount} games`)).toBeVisible();
};
