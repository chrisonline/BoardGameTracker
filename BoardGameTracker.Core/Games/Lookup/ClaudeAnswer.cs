using System.Text.Json;
using BoardGameTracker.Common;
using BoardGameTracker.Common.Exceptions;

namespace BoardGameTracker.Core.Games.Lookup;

public static class ClaudeAnswer
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static T Read<T>(ClaudeCliResult result)
    {
        var error = result.Status switch
        {
            ClaudeCliStatus.Unauthorized => Constants.Errors.GameLookupSignInRejected,
            ClaudeCliStatus.LimitReached => Constants.Errors.GameLookupLimitReached,
            _ => Constants.Errors.GameLookupFailed
        };
        if (result.Status != ClaudeCliStatus.Ok || result.Output == null)
        {
            throw new ValidationException(error);
        }

        try
        {
            return result.Output.Value.Deserialize<T>(JsonOptions) ?? throw new ValidationException(error);
        }
        catch (JsonException)
        {
            throw new ValidationException(error);
        }
    }
}
