using System.Text.Json;
using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs.Commands;
using BoardGameTracker.Common.Enums;
using BoardGameTracker.Common.Exceptions;
using BoardGameTracker.Core.Common;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class GameLookupServiceTests
{
    private readonly Mock<IClaudeCli> _claudeCliMock = new();
    private readonly Mock<IProductImageFinder> _imageFinderMock = new();
    private readonly Mock<ISettingsService> _settingsServiceMock = new();
    private readonly Mock<IDateTimeProvider> _dateTimeProviderMock = new();
    private readonly GameLookupService _service;

    public GameLookupServiceTests()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(("token-value", "opus"));
        _dateTimeProviderMock.Setup(x => x.UtcNow).Returns(new DateTime(2026, 12, 29, 0, 0, 0, DateTimeKind.Utc));
        _imageFinderMock.Setup(x => x.FindAsync(It.IsAny<IReadOnlyCollection<string>>(), It.IsAny<CancellationToken>())).ReturnsAsync([]);
        _service = new GameLookupService(_claudeCliMock.Object, _imageFinderMock.Object, _settingsServiceMock.Object, _dateTimeProviderMock.Object, NullLogger<GameLookupService>.Instance);
    }

    [Fact]
    public async Task LookupAsync_ShouldReturnTheDetailsAndCovers()
    {
        ClaudeCliRequest? request = null;
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .Callback((ClaudeCliRequest sent, CancellationToken _) => request = sent)
            .ReturnsAsync(Ok("""{"found":true,"title":" Cascadia ","yearPublished":2021,"minPlayers":1,"maxPlayers":4,"minPlayTime":30,"maxPlayTime":60,"minAge":10,"designers":[" Randy Flynn ","",null],"publishers":["KOSMOS"],"description":"Ein Legespiel.","pageUrls":["https://a.example.com/"]}"""));
        _imageFinderMock.Setup(x => x.FindAsync(new[] { "https://a.example.com/" }, It.IsAny<CancellationToken>())).ReturnsAsync([[1, 2, 3]]);

        var result = await Lookup(" Cascadia \"Kosmos\" ", "de-de");

        result.Should().BeEquivalentTo(new
        {
            Title = "Cascadia",
            YearPublished = 2021,
            MinPlayers = 1,
            MaxPlayers = 4,
            MinPlayTime = 30,
            MaxPlayTime = 60,
            MinAge = 10,
            Description = "Ein Legespiel.",
            Designers = new[] { "Randy Flynn" },
            Publishers = new[] { "KOSMOS" },
            Images = new[] { "AQID" }
        });
        using var input = JsonDocument.Parse(request!.Input);
        input.RootElement.GetProperty("game").GetString().Should().Be("Cascadia \"Kosmos\"");
        input.RootElement.GetProperty("language").GetString().Should().Be("de-de");
        input.RootElement.GetProperty("baseGame").ValueKind.Should().Be(JsonValueKind.Null);
        (request.Token, request.Model).Should().Be(("token-value", "opus"));
        using var schema = JsonDocument.Parse(request.JsonSchema);
        schema.RootElement.GetProperty("type").GetString().Should().Be("object");
    }

    [Fact]
    public async Task LookupAsync_ShouldNameTheBaseGame_ForAnExpansion()
    {
        ClaudeCliRequest? request = null;
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .Callback((ClaudeCliRequest sent, CancellationToken _) => request = sent)
            .ReturnsAsync(Ok("""{"found":true,"title":"Everdell: Pearlbrook","pageUrls":[]}"""));

        await _service.LookupAsync(new LookupGameCommand { Title = "Pearlbrook", BaseGame = " Everdell " }, TestContext.Current.CancellationToken);

        using var input = JsonDocument.Parse(request!.Input);
        input.RootElement.GetProperty("game").GetString().Should().Be("Pearlbrook");
        input.RootElement.GetProperty("baseGame").GetString().Should().Be("Everdell");
    }

    [Theory]
    [InlineData(null, "found,title,yearPublished,minPlayers,maxPlayers,minPlayTime,maxPlayTime,minAge,designers,publishers,description,pageUrls")]
    [InlineData(GameLookupPart.Description, "found,title,description")]
    [InlineData(GameLookupPart.Covers, "found,title,pageUrls")]
    [InlineData(GameLookupPart.Details, "found,title,yearPublished,minPlayers,maxPlayers,minPlayTime,maxPlayTime,minAge,designers,publishers")]
    public async Task LookupAsync_ShouldOnlyAskForTheWantedParts(GameLookupPart? part, string expectedFields)
    {
        ClaudeCliRequest? request = null;
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .Callback((ClaudeCliRequest sent, CancellationToken _) => request = sent)
            .ReturnsAsync(Ok("""{"found":true,"title":"Cascadia"}"""));

        await _service.LookupAsync(new LookupGameCommand { Title = "Cascadia", Parts = part == null ? null : [part.Value] }, TestContext.Current.CancellationToken);

        using var schema = JsonDocument.Parse(request!.JsonSchema);
        var fields = expectedFields.Split(',');
        schema.RootElement.GetProperty("properties").EnumerateObject().Select(x => x.Name).Should().Equal(fields);
        schema.RootElement.GetProperty("required").EnumerateArray().Select(x => x.GetString()).Should().Equal(fields);
        request.SystemPrompt.Contains("\"pageUrls\"", StringComparison.Ordinal).Should().Be(fields.Contains("pageUrls"));
        request.SystemPrompt.Contains("\"description\"", StringComparison.Ordinal).Should().Be(fields.Contains("description"));
    }

    [Fact]
    public async Task LookupAsync_ShouldDropImpossibleValues_AndCompleteRanges()
    {
        Answer(Ok("""{"found":true,"title":"X","yearPublished":2099,"minPlayers":5,"maxPlayers":2,"minPlayTime":20,"maxPlayTime":null,"minAge":0,"description":" ","pageUrls":[]}"""));

        var result = await Lookup("X");

        result.YearPublished.Should().BeNull();
        (result.MinPlayers, result.MaxPlayers).Should().Be((2, 5));
        (result.MinPlayTime, result.MaxPlayTime).Should().Be((20, 20));
        result.MinAge.Should().BeNull();
        result.Description.Should().BeNull();
    }

    [Fact]
    public async Task LookupAsync_ShouldReportNotFound_WithoutLoadingPages()
    {
        Answer(Ok("""{"found":false,"title":"X","pageUrls":["https://a.example.com/"]}"""));

        await ShouldFailWith(Constants.Errors.GameLookupNotFound);
        _imageFinderMock.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData(ClaudeCliStatus.Unauthorized, Constants.Errors.GameLookupSignInRejected)]
    [InlineData(ClaudeCliStatus.LimitReached, Constants.Errors.GameLookupLimitReached)]
    [InlineData(ClaudeCliStatus.Failed, Constants.Errors.GameLookupFailed)]
    public async Task LookupAsync_ShouldReportWhyClaudeDidNotAnswer(ClaudeCliStatus status, string expected)
    {
        Answer(new ClaudeCliResult(status));

        await ShouldFailWith(expected);
    }

    [Fact]
    public async Task LookupAsync_ShouldFail_WhenTheAnswerHasTheWrongShape()
    {
        Answer(Ok("""{"found":"perhaps"}"""));

        await ShouldFailWith(Constants.Errors.GameLookupFailed);
    }

    [Fact]
    public async Task LookupAsync_ShouldNotRunClaude_WhenTheFeatureIsOff()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(((string?)null, "sonnet"));

        await FluentActions.Awaiting(() => Lookup("X")).Should().ThrowAsync<FeatureDisabledException>();
        _claudeCliMock.VerifyNoOtherCalls();
    }

    private Task<BoardGameTracker.Common.DTOs.GameLookupDto> Lookup(string title, string? language = null) =>
        _service.LookupAsync(new LookupGameCommand { Title = title, Language = language }, TestContext.Current.CancellationToken);

    private async Task ShouldFailWith(string message) =>
        (await FluentActions.Awaiting(() => Lookup("X")).Should().ThrowAsync<ValidationException>()).Which.Message.Should().Be(message);

    private void Answer(ClaudeCliResult result) =>
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>())).ReturnsAsync(result);

    private static ClaudeCliResult Ok(string json)
    {
        using var document = JsonDocument.Parse(json);
        return new ClaudeCliResult(ClaudeCliStatus.Ok, document.RootElement.Clone());
    }
}
