import { type Expansion, type Game, type GamePerson, PersonType } from "@/models";

export interface Credits {
	designers: string[];
	publishers: string[];
}

export const creditsOf = (people: GamePerson[] | undefined): Credits => {
	const names = (type: PersonType) => (people ?? []).filter((person) => person.type === type).map(({ name }) => name);
	return { designers: names(PersonType.Designer), publishers: names(PersonType.Publisher) };
};

export const expansionCredits = (game: Game, expansion: Expansion): Credits => {
	const base = creditsOf(game.people);
	return {
		designers: expansion.designers?.length ? expansion.designers : base.designers,
		publishers: expansion.publishers?.length ? expansion.publishers : base.publishers,
	};
};

export const matchesCredits = (credits: Credits, designer: string | undefined, publisher: string | undefined) =>
	(designer === undefined || credits.designers.includes(designer)) &&
	(publisher === undefined || credits.publishers.includes(publisher));

export const creditOptions = (games: Game[]): Credits => {
	const all = games.flatMap((game) => [creditsOf(game.people), ...game.expansions]);
	const sorted = (names: string[]) => [...new Set(names)].sort((a, b) => a.localeCompare(b));
	return {
		designers: sorted(all.flatMap(({ designers }) => designers ?? [])),
		publishers: sorted(all.flatMap(({ publishers }) => publishers ?? [])),
	};
};
