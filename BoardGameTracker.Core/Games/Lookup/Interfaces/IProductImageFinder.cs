namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IProductImageFinder
{
    Task<IReadOnlyList<byte[]>> FindAsync(IReadOnlyCollection<string> pageUrls, CancellationToken cancellationToken);
    Task<IReadOnlyList<byte[]>> LoadAsync(IReadOnlyCollection<string> imageUrls, CancellationToken cancellationToken);
}
