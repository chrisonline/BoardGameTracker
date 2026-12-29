using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace BoardGameTracker.Core.Games.Lookup;

public static partial class ProductImageParser
{
    private const int RegexTimeoutMilliseconds = 1000;
    private static readonly string[] ProductTypes = ["Product", "ProductGroup", "Game"];
    private static readonly string[] MetaNames = ["og:image", "og:image:secure_url", "og:image:url", "twitter:image"];
    private static readonly string[] ShopArtwork = ["logo", "opengraph", "placeholder", "favicon"];

    public static string? FindImage(string html, Uri page)
    {
        try
        {
            return StructuredDataImages(html).Concat(MetaImages(html))
                .Select(candidate => Resolve(candidate, page))
                .FirstOrDefault(image => image != null);
        }
        catch (RegexMatchTimeoutException)
        {
            return null;
        }
    }

    private static string? Resolve(string? candidate, Uri page)
    {
        if (string.IsNullOrWhiteSpace(candidate)
            || !Uri.TryCreate(page, WebUtility.HtmlDecode(candidate.Trim()), out var uri)
            || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
        {
            return null;
        }

        return ShopArtwork.Any(word => uri.AbsolutePath.Contains(word, StringComparison.OrdinalIgnoreCase)) ? null : uri.AbsoluteUri;
    }

    private static IEnumerable<string?> StructuredDataImages(string html)
    {
        foreach (Match match in StructuredDataPattern().Matches(html))
        {
            var images = new List<string?>();
            try
            {
                using var document = JsonDocument.Parse(match.Groups["json"].Value);
                CollectProductImages(document.RootElement, images);
            }
            catch (JsonException)
            {
                continue;
            }

            foreach (var image in images)
            {
                yield return image;
            }
        }
    }

    private static void CollectProductImages(JsonElement element, List<string?> images)
    {
        if (element.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in element.EnumerateArray())
            {
                CollectProductImages(item, images);
            }
        }

        if (element.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        if (element.TryGetProperty("@type", out var type) && IsProduct(type) && element.TryGetProperty("image", out var image))
        {
            AddImages(image, images);
        }

        foreach (var property in element.EnumerateObject())
        {
            CollectProductImages(property.Value, images);
        }
    }

    private static bool IsProduct(JsonElement type)
    {
        return type.ValueKind switch
        {
            JsonValueKind.String => ProductTypes.Contains(type.GetString()),
            JsonValueKind.Array => type.EnumerateArray().Any(IsProduct),
            _ => false
        };
    }

    private static void AddImages(JsonElement image, List<string?> images)
    {
        switch (image.ValueKind)
        {
            case JsonValueKind.String:
                images.Add(image.GetString());
                break;
            case JsonValueKind.Array:
                foreach (var item in image.EnumerateArray())
                {
                    AddImages(item, images);
                }

                break;
            case JsonValueKind.Object:
                foreach (var name in new[] { "url", "contentUrl" })
                {
                    if (image.TryGetProperty(name, out var url))
                    {
                        AddImages(url, images);
                    }
                }

                break;
        }
    }

    private static IEnumerable<string?> MetaImages(string html)
    {
        foreach (Match tag in MetaPattern().Matches(html))
        {
            var attributes = AttributePattern().Matches(tag.Value)
                .GroupBy(match => match.Groups["name"].Value, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(group => group.Key, group => group.First().Groups["value"].Value, StringComparer.OrdinalIgnoreCase);
            var name = attributes.GetValueOrDefault("property") ?? attributes.GetValueOrDefault("name");
            if (name != null && MetaNames.Contains(name, StringComparer.OrdinalIgnoreCase))
            {
                yield return attributes.GetValueOrDefault("content");
            }
        }
    }

    [GeneratedRegex("""<script\b[^>]*application/ld\+json[^>]*>(?<json>.*?)</script>""", RegexOptions.IgnoreCase | RegexOptions.Singleline, RegexTimeoutMilliseconds)]
    private static partial Regex StructuredDataPattern();

    [GeneratedRegex("""<meta\b[^>]*>""", RegexOptions.IgnoreCase, RegexTimeoutMilliseconds)]
    private static partial Regex MetaPattern();

    [GeneratedRegex("""(?<name>[\w:-]+)\s*=\s*(?:"(?<value>[^"]*)"|'(?<value>[^']*)')""", RegexOptions.None, RegexTimeoutMilliseconds)]
    private static partial Regex AttributePattern();
}
