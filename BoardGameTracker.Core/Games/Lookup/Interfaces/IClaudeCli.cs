namespace BoardGameTracker.Core.Games.Lookup.Interfaces;

public interface IClaudeCli
{
    Task<ClaudeCliResult> RunAsync(ClaudeCliRequest request, CancellationToken cancellationToken);
}
