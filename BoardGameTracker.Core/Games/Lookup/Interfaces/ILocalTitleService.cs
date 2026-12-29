namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface ILocalTitleService
{
    Task<IReadOnlyDictionary<int, string>> FindAsync(IReadOnlyCollection<TitleNames> games, string? language, CancellationToken cancellationToken);
}
