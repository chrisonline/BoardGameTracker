using System.Text;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Images;
using BoardGameTracker.Core.Images.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class ProductImageFinderTests
{
    private readonly Mock<IPublicWebClient> _webClientMock = new();
    private readonly Mock<IImageService> _imageServiceMock = new();
    private readonly ProductImageFinder _finder;

    public ProductImageFinderTests()
    {
        _finder = new ProductImageFinder(_webClientMock.Object, _imageServiceMock.Object, NullLogger<ProductImageFinder>.Instance);
    }

    [Fact]
    public async Task FindAsync_ShouldReturnEncodedCovers_AndSkipPagesAndImagesThatFail()
    {
        Page("https://a.example.com/", "https://cdn.example.com/a.jpg");
        Page("https://b.example.com/", "https://cdn.example.com/b.jpg");
        Page("https://c.example.com/", "https://cdn.example.com/a.jpg");
        Image("https://cdn.example.com/a.jpg", [1]);
        Image("https://cdn.example.com/b.jpg", [2]);
        _imageServiceMock.Setup(x => x.EncodeCover(new byte[] { 1 })).Returns(new EncodedCover([9], 600, 600));
        _imageServiceMock.Setup(x => x.EncodeCover(new byte[] { 2 })).Returns((EncodedCover?)null);

        var result = await _finder.FindAsync(["https://a.example.com/", "https://b.example.com/", "https://c.example.com/", "https://down.example.com/"], TestContext.Current.CancellationToken);

        result.Should().ContainSingle().Which.Should().Equal(9);
        _webClientMock.Verify(x => x.GetAsync("https://cdn.example.com/a.jpg", "image/", ProductImageFinder.MaxImageBytes, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task FindAsync_ShouldLimitThePagesAndImages()
    {
        var pages = Enumerable.Range(1, 20).Select(i => $"https://s{i}.example.com/").ToList();
        foreach (var page in pages)
        {
            Page(page, $"{page}cover.jpg");
            Image($"{page}cover.jpg", [1]);
        }

        _imageServiceMock.Setup(x => x.EncodeCover(It.IsAny<byte[]>())).Returns(new EncodedCover([9], 600, 600));

        var result = await _finder.FindAsync(pages, TestContext.Current.CancellationToken);

        result.Should().HaveCount(ProductImageFinder.MaxImages);
        _webClientMock.Verify(x => x.GetAsync(It.IsAny<string>(), "text/", ProductImageFinder.MaxPageBytes, It.IsAny<CancellationToken>()), Times.Exactly(ProductImageFinder.MaxPages));
    }

    [Fact]
    public async Task FindAsync_ShouldPutPicturesShapedLikeABoxFirst()
    {
        (int Width, int Height)[] sizes = [(1024, 683), (100, 100), (600, 600), (1024, 400), (498, 600)];
        var pages = sizes.Select((_, i) => $"https://s{i}.example.com/").ToList();
        for (var i = 0; i < sizes.Length; i++)
        {
            var content = new[] { (byte)i };
            Page(pages[i], $"{pages[i]}cover.jpg");
            Image($"{pages[i]}cover.jpg", content);
            _imageServiceMock.Setup(x => x.EncodeCover(content)).Returns(new EncodedCover(content, sizes[i].Width, sizes[i].Height));
        }

        var result = await _finder.FindAsync(pages, TestContext.Current.CancellationToken);

        result.Select(cover => cover[0]).Should().Equal(2, 4, 0, 1, 3);
    }

    [Fact]
    public async Task LoadAsync_ShouldKeepTheOrder_AndSkipPicturesThatFail()
    {
        Image("https://cdn.example.com/a.jpg", [1]);
        Image("https://cdn.example.com/b.jpg", [2]);
        _imageServiceMock.Setup(x => x.EncodeCover(new byte[] { 1 })).Returns(new EncodedCover([8], 1000, 200));
        _imageServiceMock.Setup(x => x.EncodeCover(new byte[] { 2 })).Returns(new EncodedCover([9], 600, 600));

        var result = await _finder.LoadAsync(["https://cdn.example.com/a.jpg", "https://cdn.example.com/x.jpg", "https://cdn.example.com/b.jpg"], TestContext.Current.CancellationToken);

        result.Select(cover => cover[0]).Should().Equal(8, 9);
    }

    private void Page(string url, string image) =>
        _webClientMock.Setup(x => x.GetAsync(url, "text/", ProductImageFinder.MaxPageBytes, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PublicWebResponse(new Uri(url), Encoding.UTF8.GetBytes($"<meta property=\"og:image\" content=\"{image}\">")));

    private void Image(string url, byte[] content) =>
        _webClientMock.Setup(x => x.GetAsync(url, "image/", ProductImageFinder.MaxImageBytes, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PublicWebResponse(new Uri(url), content));
}
