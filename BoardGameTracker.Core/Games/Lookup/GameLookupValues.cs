namespace BoardGameTracker.Core.Games.Lookup;

public static class GameLookupValues
{
    private const int MaxCount = 10000;

    public static (int? Min, int? Max) Range(int? min, int? max)
    {
        var low = Between(min, 1, MaxCount) ?? Between(max, 1, MaxCount);
        var high = Between(max, 1, MaxCount) ?? low;
        return low > high ? (high, low) : (low, high);
    }

    public static int? Between(int? value, int min, int max)
    {
        return value >= min && value <= max ? value : null;
    }
}
