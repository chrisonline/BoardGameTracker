using System.Text.Json;
using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;
using BoardGameTracker.Common.Enums;
using BoardGameTracker.Common.Exceptions;
using BoardGameTracker.Core.Common;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using Microsoft.Extensions.Logging;

namespace BoardGameTracker.Core.Games.Lookup;

public class GameLookupService : IGameLookupService
{
    public const string FeatureName = "game-lookup";
    private const string DefaultLanguage = "en-us";
    private const int MaxTitleLength = 500;
    private const int MaxNameLength = 200;
    private const int MaxNames = 10;
    private const int MaxDescriptionLength = 4000;
    private static readonly HashSet<GameLookupPart> AllParts = [.. Enum.GetValues<GameLookupPart>()];

    private readonly IClaudeCli _claudeCli;
    private readonly IProductImageFinder _imageFinder;
    private readonly ISettingsService _settingsService;
    private readonly IDateTimeProvider _dateTimeProvider;
    private readonly ILogger<GameLookupService> _logger;

    public GameLookupService(
        IClaudeCli claudeCli,
        IProductImageFinder imageFinder,
        ISettingsService settingsService,
        IDateTimeProvider dateTimeProvider,
        ILogger<GameLookupService> logger)
    {
        _claudeCli = claudeCli;
        _imageFinder = imageFinder;
        _settingsService = settingsService;
        _dateTimeProvider = dateTimeProvider;
        _logger = logger;
    }

    public async Task<GameLookupDto> LookupAsync(LookupGameCommand command, CancellationToken cancellationToken)
    {
        var (token, model) = await _settingsService.GetClaudeSettingsAsync();
        if (token == null)
        {
            throw new FeatureDisabledException(FeatureName);
        }

        var language = string.IsNullOrWhiteSpace(command.Language) ? DefaultLanguage : command.Language.Trim();
        var baseGame = string.IsNullOrWhiteSpace(command.BaseGame) ? null : command.BaseGame.Trim();
        var input = JsonSerializer.Serialize(new { game = command.Title.Trim(), baseGame, language });
        var parts = command.Parts is { Length: > 0 } ? command.Parts.ToHashSet() : AllParts;
        _logger.LogDebug("Looking up game {Title}", command.Title);
        var result = await _claudeCli.RunAsync(new ClaudeCliRequest(GameLookupPrompt.System(parts), input, GameLookupPrompt.Schema(parts), token, model), cancellationToken);
        var answer = ClaudeAnswer.Read<Answer>(result);
        if (!answer.Found || string.IsNullOrWhiteSpace(answer.Title))
        {
            throw new ValidationException(Constants.Errors.GameLookupNotFound);
        }

        var images = await _imageFinder.FindAsync(answer.PageUrls ?? [], cancellationToken);
        var (minPlayers, maxPlayers) = GameLookupValues.Range(answer.MinPlayers, answer.MaxPlayers);
        var (minPlayTime, maxPlayTime) = GameLookupValues.Range(answer.MinPlayTime, answer.MaxPlayTime);
        return new GameLookupDto
        {
            Title = Limit(answer.Title.Trim(), MaxTitleLength),
            Description = string.IsNullOrWhiteSpace(answer.Description) ? null : Limit(answer.Description.Trim(), MaxDescriptionLength),
            YearPublished = GameLookupValues.Between(answer.YearPublished, -5000, _dateTimeProvider.UtcNow.Year + 1),
            MinPlayers = minPlayers,
            MaxPlayers = maxPlayers,
            MinPlayTime = minPlayTime,
            MaxPlayTime = maxPlayTime,
            MinAge = GameLookupValues.Between(answer.MinAge, 1, 120),
            Designers = Names(answer.Designers),
            Publishers = Names(answer.Publishers),
            Images = images.Select(Convert.ToBase64String).ToList()
        };
    }

    private static List<string> Names(IEnumerable<string?>? names)
    {
        return (names ?? [])
            .OfType<string>()
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Select(name => Limit(name.Trim(), MaxNameLength))
            .Distinct()
            .Take(MaxNames)
            .ToList();
    }

    private static string Limit(string value, int length)
    {
        return value.Length <= length ? value : value[..length];
    }

    private sealed record Answer(
        bool Found,
        string? Title,
        int? YearPublished,
        int? MinPlayers,
        int? MaxPlayers,
        int? MinPlayTime,
        int? MaxPlayTime,
        int? MinAge,
        List<string?>? Designers,
        List<string?>? Publishers,
        string? Description,
        List<string>? PageUrls);
}
