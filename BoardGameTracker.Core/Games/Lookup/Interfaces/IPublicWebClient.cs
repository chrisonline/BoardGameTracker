namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IPublicWebClient
{
    Task<PublicWebResponse?> GetAsync(string url, string mediaTypePrefix, long maxBytes, CancellationToken cancellationToken);
}
