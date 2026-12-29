using System.Text.Json;

namespace BoardGameTracker.Core.Games.Lookup;

public enum ClaudeCliStatus
{
    Ok,
    Unauthorized,
    LimitReached,
    Failed
}

public record ClaudeCliResult(ClaudeCliStatus Status, JsonElement? Output = null);
