using System.Text.Json;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;
using FluentAssertions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

public sealed class LocalTitleServiceTests : IDisposable
{
    private static readonly TitleNames[] Games =
    [
        new(325, "CATAN: Seafarers", ["Die Seefahrer von Catan", "Catan: Navegantes", "カタンの開拓者"]),
        new(926, "CATAN: Cities & Knights", ["Catan: Städte & Ritter"]),
        new(999, "Catan: Promo", ["卡坦島"])
    ];

    private readonly Mock<IClaudeCli> _claudeCliMock = new();
    private readonly Mock<ISettingsService> _settingsServiceMock = new();
    private readonly MemoryCache _cache = new(new MemoryCacheOptions());
    private readonly LocalTitleService _service;
    private ClaudeCliRequest? _request;

    public LocalTitleServiceTests()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(("token", "sonnet"));
        _service = new LocalTitleService(_claudeCliMock.Object, _settingsServiceMock.Object, _cache, NullLogger<LocalTitleService>.Instance);
    }

    public void Dispose() => _cache.Dispose();

    [Fact]
    public async Task FindAsync_ShouldOnlyAcceptNamesFromBgg_AndAskOnce()
    {
        Answer("""{"titles":[{"id":325,"name":"Die Seefahrer von Catan"},{"id":926,"name":"Made up"},{"id":1,"name":"Other"}]}""");

        var first = await Find("de-de");
        var second = await Find("de-de");

        first.Should().BeEquivalentTo(new Dictionary<int, string> { [325] = "Die Seefahrer von Catan" });
        second.Should().BeEquivalentTo(first);
        _claudeCliMock.Verify(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()), Times.Once);
        _request!.Input.Should().Contain("Städte & Ritter").And.NotContain("カタン").And.NotContain("999");
        using var schema = JsonDocument.Parse(_request.JsonSchema);
        schema.RootElement.GetProperty("type").GetString().Should().Be("object");
    }

    [Theory]
    [InlineData("en-us")]
    [InlineData(null)]
    public async Task FindAsync_ShouldNotAsk_ForEnglish(string? language)
    {
        (await Find(language)).Should().BeEmpty();
        _claudeCliMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task FindAsync_ShouldNotAsk_WithoutAToken()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(((string?)null, "sonnet"));

        (await Find("de-de")).Should().BeEmpty();
        _claudeCliMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task FindAsync_ShouldReturnNothing_AndAskAgainLater_WhenClaudeFails()
    {
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ClaudeCliResult(ClaudeCliStatus.LimitReached));

        (await Find("de-de")).Should().BeEmpty();
        (await Find("de-de")).Should().BeEmpty();
        _claudeCliMock.Verify(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    private Task<IReadOnlyDictionary<int, string>> Find(string? language) => _service.FindAsync(Games, language, TestContext.Current.CancellationToken);

    private void Answer(string json)
    {
        using var document = JsonDocument.Parse(json);
        var output = document.RootElement.Clone();
        _claudeCliMock.Setup(x => x.RunAsync(It.IsAny<ClaudeCliRequest>(), It.IsAny<CancellationToken>()))
            .Callback((ClaudeCliRequest sent, CancellationToken _) => _request = sent)
            .ReturnsAsync(new ClaudeCliResult(ClaudeCliStatus.Ok, output));
    }
}
