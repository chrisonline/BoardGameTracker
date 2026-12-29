using BoardGameTracker.Common.Models.Integrations;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Integrations;
using BoardGameTracker.Core.Settings.Interfaces;
using FluentAssertions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Integrations;

public class ClaudeConnectionTesterTests
{
    private readonly Mock<IClaudeCli> _claudeCliMock = new();
    private readonly Mock<ISettingsService> _settingsServiceMock = new();

    [Theory]
    [InlineData(ClaudeCliStatus.Ok, IntegrationMessageKeys.Ok)]
    [InlineData(ClaudeCliStatus.Unauthorized, IntegrationMessageKeys.Unauthorized)]
    [InlineData(ClaudeCliStatus.LimitReached, IntegrationMessageKeys.RateLimited)]
    [InlineData(ClaudeCliStatus.Failed, IntegrationMessageKeys.UnexpectedResponse)]
    public async Task TestAsync_ShouldReportTheAnswer(ClaudeCliStatus status, string expected)
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(("token", "opus"));
        _claudeCliMock.Setup(x => x.RunAsync(It.Is<ClaudeCliRequest>(r => r.Token == "token" && r.Model == "opus"), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ClaudeCliResult(status));

        (await TestAsync()).MessageKey.Should().Be(expected);
    }

    [Fact]
    public async Task TestAsync_ShouldNotRunClaude_WithoutAToken()
    {
        _settingsServiceMock.Setup(x => x.GetClaudeSettingsAsync()).ReturnsAsync(((string?)null, "sonnet"));

        (await TestAsync()).Should().Be(IntegrationTestResult.NotConfigured);
        _claudeCliMock.VerifyNoOtherCalls();
    }

    private Task<IntegrationTestResult> TestAsync() =>
        new ClaudeConnectionTester(_claudeCliMock.Object, _settingsServiceMock.Object).TestAsync(TestContext.Current.CancellationToken);
}
