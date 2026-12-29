using BoardGameTracker.Core.Configuration.Interfaces;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Tests.Support;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace BoardGameTracker.Tests.Games.Lookup;

[Collection(EnvironmentVariablesCollection.Name)]
public sealed class ClaudeCliTests : IDisposable
{
    private static readonly ClaudeCliRequest Request = new("system", "{\"game\":\"Überzwerge\"}", "{}");
    private readonly string? _originalPath = Environment.GetEnvironmentVariable("PATH");
    private readonly string _folder = Directory.CreateTempSubdirectory("claude-cli-tests").FullName;
    private readonly Mock<IEnvironmentProvider> _environmentProviderMock = new();

    public ClaudeCliTests()
    {
        _environmentProviderMock.Setup(x => x.ClaudeCodeToken).Returns("token-value");
        _environmentProviderMock.Setup(x => x.GameLookupModel).Returns("sonnet");
    }

    public void Dispose()
    {
        Environment.SetEnvironmentVariable("PATH", _originalPath);
        Directory.Delete(_folder, recursive: true);
    }

    [Fact]
    public void CreateStartInfo_ShouldOnlyAllowWebSearch_AndHideTheServerEnvironment()
    {
        var startInfo = ClaudeCli.CreateStartInfo(Request, "token-value", "sonnet", _folder);

        startInfo.FileName.Should().Be("claude");
        startInfo.ArgumentList.Should().ContainInConsecutiveOrder("--tools", "WebSearch", "--allowedTools", "WebSearch", "--permission-mode", "dontAsk");
        startInfo.ArgumentList.Should().Contain(["-p", "--restricted", "--strict-mcp-config", "--no-session-persistence"]);
        startInfo.ArgumentList.Should().NotContain(argument => argument.Contains("token-value") || argument.Contains("Überzwerge"));
        startInfo.Environment.Keys.Should().BeEquivalentTo("PATH", "HOME", "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "DISABLE_AUTOUPDATER");
        startInfo.Environment["CLAUDE_CODE_OAUTH_TOKEN"].Should().Be("token-value");
    }

    [Theory]
    [InlineData("""{"is_error":false,"structured_output":{"found":true}}""", ClaudeCliStatus.Ok)]
    [InlineData("""{"is_error":false,"result":"no"}""", ClaudeCliStatus.Failed)]
    [InlineData("""{"is_error":true,"api_error_status":401}""", ClaudeCliStatus.Unauthorized)]
    [InlineData("""{"is_error":true,"api_error_status":429}""", ClaudeCliStatus.LimitReached)]
    [InlineData("""{"is_error":true,"api_error_status":529}""", ClaudeCliStatus.Failed)]
    [InlineData("""{"is_error":true,"api_error_status":null}""", ClaudeCliStatus.Failed)]
    [InlineData("[]", ClaudeCliStatus.Failed)]
    [InlineData("error: unknown option", ClaudeCliStatus.Failed)]
    [InlineData("", ClaudeCliStatus.Failed)]
    public void ParseOutput_ShouldMapTheAnswer(string output, ClaudeCliStatus expected)
    {
        ClaudeCli.ParseOutput(output).Status.Should().Be(expected);
    }

    [Fact]
    public async Task RunAsync_ShouldPassTheInputOnStandardInput_AndReturnTheStructuredOutput()
    {
        Assert.SkipWhen(OperatingSystem.IsWindows(), "Uses a shell script");
        InstallFakeClaude("""printf '{"is_error":false,"structured_output":{"echo":%s,"token":"%s"}}' "$(cat)" "$CLAUDE_CODE_OAUTH_TOKEN" """);
        using var cli = CreateCli();

        var result = await cli.RunAsync(Request, TestContext.Current.CancellationToken);

        result.Status.Should().Be(ClaudeCliStatus.Ok);
        result.Output!.Value.GetProperty("echo").GetProperty("game").GetString().Should().Be("Überzwerge");
        result.Output.Value.GetProperty("token").GetString().Should().Be("token-value");
    }

    [Fact]
    public async Task RunAsync_ShouldFail_WhenClaudeCodeIsNotInstalled()
    {
        Environment.SetEnvironmentVariable("PATH", _folder);
        using var cli = CreateCli();

        var result = await cli.RunAsync(Request, TestContext.Current.CancellationToken);

        result.Status.Should().Be(ClaudeCliStatus.Failed);
    }

    [Fact]
    public async Task RunAsync_ShouldStopTheProcess_WhenTheRequestIsCancelled()
    {
        Assert.SkipWhen(OperatingSystem.IsWindows(), "Uses a shell script");
        InstallFakeClaude("cat > /dev/null; sleep 30");
        using var cli = CreateCli();
        using var cancellation = CancellationTokenSource.CreateLinkedTokenSource(TestContext.Current.CancellationToken);
        cancellation.CancelAfter(TimeSpan.FromMilliseconds(300));

        var action = () => cli.RunAsync(Request, cancellation.Token);

        await action.Should().ThrowAsync<OperationCanceledException>();
    }

    private ClaudeCli CreateCli() => new(_environmentProviderMock.Object, NullLogger<ClaudeCli>.Instance);

    private void InstallFakeClaude(string script)
    {
        var file = Path.Combine(_folder, "claude");
        File.WriteAllText(file, $"#!/bin/sh\n{script}\n");
        if (!OperatingSystem.IsWindows())
        {
            File.SetUnixFileMode(file, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
        }

        Environment.SetEnvironmentVariable("PATH", $"{_folder}{Path.PathSeparator}{_originalPath}");
    }
}
