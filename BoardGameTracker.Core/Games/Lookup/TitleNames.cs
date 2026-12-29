namespace BoardGameTracker.Core.Games.Lookup;

public sealed record TitleNames(int BggId, string Title, IReadOnlyList<string> Names);
