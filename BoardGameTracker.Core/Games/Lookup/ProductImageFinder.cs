using System.Text;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Images.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public class ProductImageFinder : IProductImageFinder
{
    public const int MaxImages = 4;
    public const int MaxPages = 8;
    public const long MaxPageBytes = 4 * 1024 * 1024;
    public const long MaxImageBytes = 10 * 1024 * 1024;

    private readonly IPublicWebClient _webClient;
    private readonly IImageService _imageService;
    private readonly ILogger<ProductImageFinder> _logger;

    public ProductImageFinder(IPublicWebClient webClient, IImageService imageService, ILogger<ProductImageFinder> logger)
    {
        _webClient = webClient;
        _imageService = imageService;
        _logger = logger;
    }

    public async Task<IReadOnlyList<byte[]>> FindAsync(IReadOnlyCollection<string> pageUrls, CancellationToken cancellationToken)
    {
        var pages = pageUrls.Distinct().Take(MaxPages).ToList();
        var imageUrls = await Task.WhenAll(pages.Select(url => FindImageUrlAsync(url, cancellationToken)));
        var candidates = imageUrls.OfType<string>().Distinct().Take(MaxImages).ToList();
        var downloads = await Task.WhenAll(candidates.Select(url => _webClient.GetAsync(url, "image/", MaxImageBytes, cancellationToken)));
        var covers = downloads
            .OfType<PublicWebResponse>()
            .Select(download => _imageService.EncodeCover(download.Content))
            .OfType<byte[]>()
            .ToList();
        _logger.LogDebug("Found {Covers} covers on {Pages} pages", covers.Count, pages.Count);
        return covers;
    }

    private async Task<string?> FindImageUrlAsync(string pageUrl, CancellationToken cancellationToken)
    {
        var page = await _webClient.GetAsync(pageUrl, "text/", MaxPageBytes, cancellationToken);
        return page == null ? null : ProductImageParser.FindImage(Encoding.UTF8.GetString(page.Content), page.Address);
    }
}
