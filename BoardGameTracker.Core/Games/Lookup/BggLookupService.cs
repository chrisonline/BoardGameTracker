using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;
using BoardGamer.BoardGameGeek.BoardGameGeekXmlApi2;
using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.Exceptions;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public partial class BggLookupService : IBggLookupService
{
    private const int ThingRequestBatchSize = 20;
    private const int MaxCandidates = 40;
    private const int MaxResults = 20;
    private const string LanguageLink = "language";

    private static readonly Dictionary<string, string> LanguageNames = new(StringComparer.OrdinalIgnoreCase)
    {
        ["de"] = "German",
        ["es"] = "Spanish",
        ["fr"] = "French",
        ["it"] = "Italian",
        ["nl"] = "Dutch"
    };

    private readonly IBoardGameGeekXmlApi2Client _bggClient;
    private readonly ISettingsService _settingsService;
    private readonly IProductImageFinder _imageFinder;
    private readonly ILocalTitleService _localTitleService;
    private readonly ILogger<BggLookupService> _logger;

    public BggLookupService(
        IBoardGameGeekXmlApi2Client bggClient,
        ISettingsService settingsService,
        IProductImageFinder imageFinder,
        ILocalTitleService localTitleService,
        ILogger<BggLookupService> logger)
    {
        _bggClient = bggClient;
        _settingsService = settingsService;
        _imageFinder = imageFinder;
        _localTitleService = localTitleService;
        _logger = logger;
    }

    public async Task<IReadOnlyList<BggSearchResultDto>> SearchAsync(string search, CancellationToken cancellationToken)
    {
        await EnsureConfiguredAsync();

        var link = GameLinkPattern().Match(search);
        if (link.Success)
        {
            return await FindByIdAsync(link.Groups["id"].Value, cancellationToken);
        }

        var candidates = (await FindHitsAsync(search, cancellationToken))
            .OrderBy(hit => MatchRank(hit, search))
            .ThenBy(hit => hit.Name.Length)
            .DistinctBy(hit => hit.Id)
            .Take(MaxCandidates)
            .ToList();
        var things = await FetchThingsAsync(candidates.Select(hit => hit.Id), cancellationToken);
        var results = candidates
            .OrderBy(hit => MatchRank(hit, search) == 0 ? 0 : 1)
            .ThenByDescending(hit => things.GetValueOrDefault(hit.Id)?.Statistics?.Ratings?.UsersRated ?? 0)
            .Select(hit => ToResult(hit, things.GetValueOrDefault(hit.Id)));
        return (await FindByIdAsync(search, cancellationToken))
            .Concat(results)
            .DistinctBy(result => result.BggId)
            .Take(MaxResults)
            .ToList();
    }

    public async Task<GameLookupDto?> GetDetailsAsync(int bggId, string? language, CancellationToken cancellationToken)
    {
        await EnsureConfiguredAsync();

        var response = await RunAsync(() => _bggClient.GetThingAsync(new ThingRequest([bggId], versions: true, stats: true)), cancellationToken);
        var item = response.Result?.FirstOrDefault();
        if (item == null || string.IsNullOrWhiteSpace(item.Name))
        {
            return null;
        }

        var ratings = item.Statistics?.Ratings;
        var editions = EditionsIn(item, language);
        var images = await _imageFinder.LoadAsync(CoverUrls(item, editions), cancellationToken);
        var (minPlayers, maxPlayers) = GameLookupValues.Range(item.MinPlayers, item.MaxPlayers);
        var (minPlayTime, maxPlayTime) = GameLookupValues.Range(item.MinPlayingTime, item.MaxPlayingTime);
        return new GameLookupDto
        {
            BggId = item.Id,
            Title = item.Name.Trim(),
            Description = string.IsNullOrWhiteSpace(item.Description) ? null : item.Description.Trim(),
            YearPublished = item.YearPublished is null or 0 ? null : item.YearPublished,
            MinPlayers = minPlayers,
            MaxPlayers = maxPlayers,
            MinPlayTime = minPlayTime,
            MaxPlayTime = maxPlayTime,
            MinAge = GameLookupValues.Between(item.MinAge, 1, 120),
            Rating = ratings?.Average is > 0 and <= 10 ? ratings.Average : null,
            Weight = ratings?.AverageWeight is > 0 and <= 5 ? ratings.AverageWeight : null,
            Designers = BggCredits.Designers(item),
            Publishers = BggCredits.Publishers(item, editions),
            Images = images.Select(Convert.ToBase64String).ToList()
        };
    }

    public async Task<IReadOnlyList<BggExpansionDto>> DescribeExpansionsAsync(IReadOnlyCollection<int> bggIds, string? language, CancellationToken cancellationToken)
    {
        await EnsureConfiguredAsync();

        var things = new List<ThingResponse.Item>();
        try
        {
            foreach (var chunk in bggIds.Where(id => id > 0).Distinct().Chunk(ThingRequestBatchSize))
            {
                things.AddRange((await FetchThingsAsync(chunk, cancellationToken)).Values);
            }
        }
        catch (BggRateLimitException ex)
        {
            _logger.LogWarning(ex, "Only {Count} of {Total} expansions were described", things.Count, bggIds.Count);
        }

        var named = things
            .Where(thing => !string.IsNullOrWhiteSpace(thing.Name))
            .Select(thing => new TitleNames(thing.Id, thing.Name, [thing.Name, .. thing.AlternateNames ?? []]))
            .ToDictionary(thing => thing.BggId);
        var titles = await _localTitleService.FindAsync(named.Values, language, cancellationToken);
        return things.Select(thing => new BggExpansionDto
        {
            BggId = thing.Id,
            LocalTitle = titles.GetValueOrDefault(thing.Id),
            Names = named.TryGetValue(thing.Id, out var names) ? names.Names.ToList() : [],
            YearPublished = thing.YearPublished is null or 0 ? null : thing.YearPublished,
            Image = string.IsNullOrWhiteSpace(thing.Thumbnail) ? null : thing.Thumbnail
        }).ToList();
    }

    private static List<ThingResponse.BoardGameVersion> EditionsIn(ThingResponse.Item item, string? language)
    {
        var code = (language ?? string.Empty).Split('-', '_')[0];
        return LanguageNames.TryGetValue(code, out var name)
            ? (item.Versions ?? [])
                .OfType<ThingResponse.BoardGameVersion>()
                .Where(edition => (edition.Links ?? []).Any(link => link.Type == LanguageLink && link.Value == name))
                .OrderBy(edition => edition.Links.Count(link => link.Type == LanguageLink))
                .ThenByDescending(edition => edition.YearPublished)
                .ToList()
            : [];
    }

    private static List<string> CoverUrls(ThingResponse.Item item, IEnumerable<ThingResponse.BoardGameVersion> editions)
    {
        return editions
            .Select(edition => edition.Image)
            .Take(ProductImageFinder.MaxImages - 1)
            .Append(item.Image)
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Distinct()
            .ToList();
    }

    private async Task<IReadOnlyList<BggSearchResultDto>> FindByIdAsync(string search, CancellationToken cancellationToken)
    {
        if (!int.TryParse(search, NumberStyles.None, CultureInfo.InvariantCulture, out var bggId) || bggId < 1)
        {
            return [];
        }

        var things = await FetchThingsAsync([bggId], cancellationToken);
        return things.Values
            .Where(thing => thing.Type is Constants.Bgg.BoardGame or Constants.Bgg.Expansion && !string.IsNullOrWhiteSpace(thing.Name))
            .Select(thing => ToResult(new SearchResponse.Item { Id = thing.Id, Name = thing.Name, Type = thing.Type }, thing))
            .ToList();
    }

    private async Task<List<SearchResponse.Item>> FindHitsAsync(string search, CancellationToken cancellationToken)
    {
        var request = new SearchRequest(search, $"{Constants.Bgg.BoardGame},{Constants.Bgg.Expansion}");
        var response = await RunAsync(() => _bggClient.SearchAsync(request), cancellationToken);
        return (response.Result?.Items ?? []).Where(hit => !string.IsNullOrWhiteSpace(hit.Name)).ToList();
    }

    private async Task<Dictionary<int, ThingResponse.Item>> FetchThingsAsync(IEnumerable<int> bggIds, CancellationToken cancellationToken)
    {
        var things = new Dictionary<int, ThingResponse.Item>();
        foreach (var chunk in bggIds.Chunk(ThingRequestBatchSize))
        {
            var response = await RunAsync(() => _bggClient.GetThingAsync(new ThingRequest(chunk, stats: true)), cancellationToken);
            foreach (var item in response.Result ?? [])
            {
                things[item.Id] = item;
            }
        }

        return things;
    }

    private async Task<T> RunAsync<T>(Func<Task<T>> request, CancellationToken cancellationToken)
    {
        try
        {
            return await request().WaitAsync(cancellationToken);
        }
        catch (BoardGameGeekHttpException ex) when (ex.StatusCode == HttpStatusCode.Unauthorized)
        {
            _logger.LogWarning(ex, "BGG API key is invalid or expired");
            throw new ValidationException("Invalid BGG API key. Please check your API key in settings.");
        }
        catch (BoardGameGeekHttpException ex) when (ex.StatusCode == HttpStatusCode.TooManyRequests)
        {
            _logger.LogWarning(ex, "BGG rate-limited the search");
            throw new BggRateLimitException();
        }
    }

    private async Task EnsureConfiguredAsync()
    {
        if (!await _settingsService.IsBggEnabled())
        {
            throw new BggFeatureDisabledException();
        }
    }

    private static int MatchRank(SearchResponse.Item hit, string search)
    {
        if (hit.Name.Equals(search, StringComparison.OrdinalIgnoreCase))
        {
            return 0;
        }

        return hit.Name.StartsWith(search, StringComparison.OrdinalIgnoreCase) ? 1 : 2;
    }

    private static BggSearchResultDto ToResult(SearchResponse.Item hit, ThingResponse.Item? thing)
    {
        var title = string.IsNullOrWhiteSpace(thing?.Name) ? hit.Name : thing.Name;
        return new BggSearchResultDto
        {
            BggId = hit.Id,
            Title = title,
            MatchedTitle = title == hit.Name ? null : hit.Name,
            YearPublished = thing?.YearPublished ?? hit.YearPublished,
            Image = string.IsNullOrWhiteSpace(thing?.Thumbnail) ? null : thing.Thumbnail,
            IsExpansion = (thing?.Type ?? hit.Type) == Constants.Bgg.Expansion
        };
    }

    [GeneratedRegex(@"boardgamegeek\.com/boardgame(?:expansion)?/(?<id>\d{1,9})", RegexOptions.IgnoreCase, 1000)]
    private static partial Regex GameLinkPattern();
}
