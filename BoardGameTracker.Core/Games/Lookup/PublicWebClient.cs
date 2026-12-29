using System.Net;
using System.Net.Sockets;
using BoardGameTracker.Core.Auth.Pictures;
using BoardGameTracker.Core.Common;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public class PublicWebClient : IPublicWebClient
{
    public const string HttpClientName = "game-lookup";
    public const int MaxRedirects = 4;
    public static readonly TimeSpan Timeout = TimeSpan.FromSeconds(10);

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IHostAddressResolver _resolver;
    private readonly ILogger<PublicWebClient> _logger;

    public PublicWebClient(IHttpClientFactory httpClientFactory, IHostAddressResolver resolver, ILogger<PublicWebClient> logger)
    {
        _httpClientFactory = httpClientFactory;
        _resolver = resolver;
        _logger = logger;
    }

    public async Task<PublicWebResponse?> GetAsync(string url, string mediaTypePrefix, long maxBytes, CancellationToken cancellationToken)
    {
        if (!SecureUrlPolicy.IsPublicWebAddress(url))
        {
            _logger.LogDebug("Skipped {Url} because it is not a public web address", url);
            return null;
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(Timeout);
        try
        {
            return await FetchAsync(new Uri(url), mediaTypePrefix, maxBytes, timeout.Token);
        }
        catch (Exception ex) when (ex is HttpRequestException or SocketException or IOException or InvalidDataException
                                   || (ex is OperationCanceledException && !cancellationToken.IsCancellationRequested))
        {
            _logger.LogDebug(ex, "Could not load {Url}", url);
            return null;
        }
    }

    private async Task<PublicWebResponse?> FetchAsync(Uri target, string mediaTypePrefix, long maxBytes, CancellationToken cancellationToken)
    {
        using var client = _httpClientFactory.CreateClient(HttpClientName);
        for (var hop = 0; hop <= MaxRedirects; hop++)
        {
            var addresses = await _resolver.ResolveAsync(target.IdnHost, cancellationToken);
            if (addresses.Length == 0 || addresses.Any(SecureUrlPolicy.IsInternalAddress))
            {
                _logger.LogWarning("Refused to load a page because {Host} does not resolve to a public address", target.Host);
                return null;
            }

            using var request = new HttpRequestMessage(HttpMethod.Get, target);
            request.Options.Set(PinnedAddressConnector.PinnedAddresses, addresses);
            request.Headers.Accept.ParseAdd($"{mediaTypePrefix.TrimEnd('/')}/*");
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);

            if (IsRedirect(response.StatusCode) && response.Headers.Location != null)
            {
                target = new Uri(target, response.Headers.Location);
                if (!SecureUrlPolicy.IsPublicWebAddress(target.AbsoluteUri))
                {
                    _logger.LogWarning("Refused a redirect to {Host} because it is not a public web address", target.Host);
                    return null;
                }

                continue;
            }

            var mediaType = response.Content.Headers.ContentType?.MediaType;
            if (!response.IsSuccessStatusCode || mediaType?.StartsWith(mediaTypePrefix, StringComparison.OrdinalIgnoreCase) != true)
            {
                _logger.LogDebug("{Host} answered with {StatusCode} and {MediaType}", target.Host, (int)response.StatusCode, mediaType);
                return null;
            }

            var content = await ReadAsync(response.Content, maxBytes, cancellationToken);
            return content == null ? null : new PublicWebResponse(target, content);
        }

        return null;
    }

    private static async Task<byte[]?> ReadAsync(HttpContent content, long maxBytes, CancellationToken cancellationToken)
    {
        if (content.Headers.ContentLength > maxBytes)
        {
            return null;
        }

        await using var stream = await content.ReadAsStreamAsync(cancellationToken);
        using var buffer = new MemoryStream();
        var chunk = new byte[81920];
        int read;
        while ((read = await stream.ReadAsync(chunk, cancellationToken)) > 0)
        {
            if (buffer.Length + read > maxBytes)
            {
                return null;
            }

            await buffer.WriteAsync(chunk.AsMemory(0, read), cancellationToken);
        }

        return buffer.ToArray();
    }

    private static bool IsRedirect(HttpStatusCode status)
    {
        return status is HttpStatusCode.MovedPermanently or HttpStatusCode.Found or HttpStatusCode.SeeOther
            or HttpStatusCode.TemporaryRedirect or HttpStatusCode.PermanentRedirect;
    }
}
