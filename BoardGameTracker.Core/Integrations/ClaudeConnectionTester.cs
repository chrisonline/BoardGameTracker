using BoardGameTracker.Common.Enums;
using BoardGameTracker.Common.Models.Integrations;
using BoardGameTracker.Core.Games.Lookup;
using BoardGameTracker.Core.Games.Lookup.Interfaces;
using BoardGameTracker.Core.Integrations.Interfaces;
using BoardGameTracker.Core.Settings.Interfaces;

namespace BoardGameTracker.Core.Integrations;

public class ClaudeConnectionTester : IIntegrationTester
{
    private const string SystemPrompt = "This is a connection test. Do not search. Answer with ok set to true.";
    private const string Schema = """{"type":"object","additionalProperties":false,"properties":{"ok":{"type":"boolean"}},"required":["ok"]}""";

    private readonly IClaudeCli _claudeCli;
    private readonly ISettingsService _settingsService;

    public ClaudeConnectionTester(IClaudeCli claudeCli, ISettingsService settingsService)
    {
        _claudeCli = claudeCli;
        _settingsService = settingsService;
    }

    public IntegrationKind Integration => IntegrationKind.Claude;

    public async Task<IntegrationTestResult> TestAsync(CancellationToken cancellationToken = default)
    {
        var (token, model) = await _settingsService.GetClaudeSettingsAsync();
        if (token == null)
        {
            return IntegrationTestResult.NotConfigured;
        }

        var result = await _claudeCli.RunAsync(new ClaudeCliRequest(SystemPrompt, "test", Schema, token, model), cancellationToken);
        return result.Status switch
        {
            ClaudeCliStatus.Ok => IntegrationTestResult.Ok,
            ClaudeCliStatus.Unauthorized => IntegrationTestResult.Unauthorized,
            ClaudeCliStatus.LimitReached => IntegrationTestResult.RateLimited,
            _ => IntegrationTestResult.Unreachable(IntegrationMessageKeys.UnexpectedResponse)
        };
    }
}
