using BoardGamer.BoardGameGeek.BoardGameGeekXmlApi2;
using BoardGameTracker.Common;

namespace BoardGameTracker.Core.Games.Lookup;

public static class BggCredits
{
    private const int MaxDesigners = 10;

    public static List<string> Designers(ThingResponse.Item item)
    {
        return Names(item.Links, Constants.Bgg.Designer)
            .Where(name => name != "(Uncredited)")
            .Take(MaxDesigners)
            .ToList();
    }

    public static List<string> Publishers(ThingResponse.Item item, IEnumerable<ThingResponse.BoardGameVersion> editions)
    {
        var translated = editions
            .Select(edition => Names(edition.Links, Constants.Bgg.Publisher).Take(1).ToList())
            .FirstOrDefault(names => names.Count > 0);
        return translated ?? Names(item.Links, Constants.Bgg.Publisher).Take(1).ToList();
    }

    private static IEnumerable<string> Names(IEnumerable<ThingResponse.Link>? links, string type)
    {
        return (links ?? [])
            .Where(link => link.Type == type && !string.IsNullOrWhiteSpace(link.Value))
            .Select(link => link.Value.Trim())
            .Distinct();
    }
}
