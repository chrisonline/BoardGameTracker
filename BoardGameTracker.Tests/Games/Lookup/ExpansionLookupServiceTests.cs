using System.Text.Json;
using BoardGameTracker.Common;
using BoardGameTracker.Common.DTOs;
using BoardGameTracker.Common.DTOs.Commands;
using BoardGameTracker.Common.Exceptions;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public class ExpansionLookupServiceTests
{
    private readonly Mock<IClaudeCli> _claudeCliMock = new();
    private readonly Mock<IProductImageFinder> _imageFinderMock = new();
    private readonly Mock<ISettingsService> _settingsServiceMock = new();
    private readonly ExpansionLookupService _service;
    private ClaudeCliRequest? _request;

    public ExpansionLookupServiceTests()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(("token-value", "opus"));
        _service = new ExpansionLookupService(_claudeCliMock.Object, _imageFinderMock.Object, _settingsServiceMock.Object, NullLogger<ExpansionLookupService>.Instance);
    }

    [Fact]
    public async Task FindAsync_ShouldListEachExpansionOnce_WithItsCover()
    {
        Answer("""{"found":true,"expansions":[{"title":" Everdell: Pearlbrook ","yearPublished":2019,"pageUrls":["https://a.example.com/","https://b.example.com/","https://c.example.com/"]},{"title":"everdell: pearlbrook","yearPublished":2020,"pageUrls":[]},{"title":" ","yearPublished":null,"pageUrls":[]},{"title":"Everdell: Newleaf","yearPublished":0,"pageUrls":[]}]}""");
        _imageFinderMock.Setup(x => x.FindAsync(new[] { "https://a.example.com/", "https://b.example.com/" }, It.IsAny<CancellationToken>())).ReturnsAsync([[1, 2, 3], [4]]);

        var result = await Find();

        result.Should().BeEquivalentTo(
            [
                new ExpansionLookupDto { Title = "Everdell: Pearlbrook", YearPublished = 2019, Image = "AQID" },
                new ExpansionLookupDto { Title = "Everdell: Newleaf" }
            ],
            options => options.WithStrictOrdering());
        using var input = JsonDocument.Parse(_request!.Input);
        input.RootElement.GetProperty("game").GetString().Should().Be("Everdell");
        input.RootElement.GetProperty("language").GetString().Should().Be("de-de");
        (_request.Token, _request.Model).Should().Be(("token-value", "opus"));
        using var schema = JsonDocument.Parse(_request.JsonSchema);
        schema.RootElement.GetProperty("type").GetString().Should().Be("object");
    }

    [Theory]
    [InlineData("""{"found":false,"expansions":[]}""", Constants.Errors.GameLookupNotFound)]
    [InlineData("""{"found":"perhaps"}""", Constants.Errors.GameLookupFailed)]
    public async Task FindAsync_ShouldReportAnUnusableAnswer(string answer, string expected)
    {
        Answer(answer);

        (await ((Func<Task>)Find).Should().ThrowAsync<ValidationException>()).Which.Message.Should().Be(expected);
    }

    [Fact]
    public async Task FindAsync_ShouldBeOff_WithoutAToken()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(((string?)null, "sonnet"));

        await ((Func<Task>)Find).Should().ThrowAsync<FeatureDisabledException>();
        _claudeCliMock.VerifyNoOtherCalls();
    }

    private Task<IReadOnlyList<ExpansionLookupDto>> Find() =>
        _service.FindAsync(new LookupExpansionsCommand { Game = " Everdell ", Language = "de-de" }, TestContext.Current.CancellationToken);

    private void Answer(string json)
    {
        using var document = JsonDocument.Parse(json);
        var output = document.RootElement.Clone();
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .Callback((ClaudeCliRequest sent, CancellationToken _) => _request = sent)
            .ReturnsAsync(new ClaudeCliResult(ClaudeCliStatus.Ok, output));
    }
}
