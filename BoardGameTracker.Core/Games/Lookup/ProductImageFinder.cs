using System.Text;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Images;
using BoardGameTracker.Core.Images.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public class ProductImageFinder : IProductImageFinder
{
    public const int MaxImages = 8;
    public const int MaxPages = 16;
    public const long MaxPageBytes = 4 * 1024 * 1024;
    public const long MaxImageBytes = 10 * 1024 * 1024;

    private const int MinCoverSize = 150;
    private const double MaxCoverRatio = 1.4;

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
        var covers = await LoadCoversAsync(imageUrls.OfType<string>(), cancellationToken);
        _logger.LogDebug("Found {Covers} covers on {Pages} pages", covers.Count, pages.Count);
        return covers.OrderByDescending(LooksLikeABox).Take(MaxImages).Select(cover => cover.Content).ToList();
    }

    public async Task<IReadOnlyList<byte[]>> LoadAsync(IReadOnlyCollection<string> imageUrls, CancellationToken cancellationToken)
    {
        var covers = await LoadCoversAsync(imageUrls.Take(MaxImages), cancellationToken);
        return covers.Select(cover => cover.Content).ToList();
    }

    private async Task<List<EncodedCover>> LoadCoversAsync(IEnumerable<string> imageUrls, CancellationToken cancellationToken)
    {
        var candidates = imageUrls.Distinct().ToList();
        var downloads = await Task.WhenAll(candidates.Select(url => _webClient.GetAsync(url, "image/", MaxImageBytes, cancellationToken)));
        return downloads
            .OfType<PublicWebResponse>()
            .Select(download => _imageService.EncodeCover(download.Content))
            .OfType<EncodedCover>()
            .ToList();
    }

    private static bool LooksLikeABox(EncodedCover cover)
    {
        var shortSide = Math.Min(cover.Width, cover.Height);
        var longSide = Math.Max(cover.Width, cover.Height);
        return longSide >= MinCoverSize && longSide <= shortSide * MaxCoverRatio;
    }

    private async Task<string?> FindImageUrlAsync(string pageUrl, CancellationToken cancellationToken)
    {
        var page = await _webClient.GetAsync(pageUrl, "text/", MaxPageBytes, cancellationToken);
        return page == null ? null : ProductImageParser.FindImage(Encoding.UTF8.GetString(page.Content), page.Address);
    }
}
