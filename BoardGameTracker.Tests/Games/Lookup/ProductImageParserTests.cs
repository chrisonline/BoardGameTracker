using BoardGameTracker.Core.Games.Lookup;
using FluentAssertions;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class ProductImageParserTests
{
    private static readonly Uri Page = new("https://shop.example.com/spiele/cascadia");

    [Theory]
    [InlineData("""<script type="application/ld+json">{"@type":"Product","image":"https://cdn.example.com/a.jpg"}</script>""", "https://cdn.example.com/a.jpg")]
    [InlineData("""<script type="application/ld+json">{"@type":["Thing","Product"],"image":["/a.jpg","/b.jpg"]}</script>""", "https://shop.example.com/a.jpg")]
    [InlineData("""<script type="application/ld+json">{"@graph":[{"@type":"Organization","image":"/o.jpg"},{"@type":"Product","image":{"@type":"ImageObject","url":"/a.jpg"}}]}</script>""", "https://shop.example.com/a.jpg")]
    [InlineData("""<script type="application/ld+json">{"@type":"Product","image":"/a.jpg?w=6&amp;h=7"}</script>""", "https://shop.example.com/a.jpg?w=6&h=7")]
    [InlineData("""<meta property="og:image" content="//cdn.example.com/a.jpg">""", "https://cdn.example.com/a.jpg")]
    [InlineData("""<META content='/a.jpg' name='twitter:image' />""", "https://shop.example.com/a.jpg")]
    [InlineData("""<script type="application/ld+json">{broken</script><meta property="og:image" content="/a.jpg">""", "https://shop.example.com/a.jpg")]
    [InlineData("""<meta property="og:image" content="/logo.png"><meta property="twitter:image" content="/a.jpg">""", "https://shop.example.com/a.jpg")]
    [InlineData("""<meta property="og:image" content="/a.jpg"><script type="application/ld+json">{"@type":"Product","image":"/b.jpg"}</script>""", "https://shop.example.com/b.jpg")]
    public void FindImage_ShouldReturnTheProductImage(string html, string expected)
    {
        ProductImageParser.FindImage(html, Page).Should().Be(expected);
    }

    [Theory]
    [InlineData("")]
    [InlineData("<html><img src=\"/a.jpg\"></html>")]
    [InlineData("""<script type="application/ld+json">{"@type":"Organization","image":"/a.jpg"}</script>""")]
    [InlineData("""<meta property="og:image" content="https://shop.example.com/Logo/shop.jpg">""")]
    [InlineData("""<meta property="og:image" content="data:image/png;base64,AAAA">""")]
    [InlineData("""<meta property="og:image" content="">""")]
    [InlineData("""<meta property="og:title" content="/a.jpg">""")]
    public void FindImage_ShouldReturnNull_WhenThePageHasNoProductImage(string html)
    {
        ProductImageParser.FindImage(html, Page).Should().BeNull();
    }
}
