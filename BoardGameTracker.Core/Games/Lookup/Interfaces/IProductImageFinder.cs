namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IProductImageFinder
{
    Task<IReadOnlyList<byte[]>> FindAsync(IReadOnlyCollection<string> pageUrls, CancellationToken cancellationToken);
}
