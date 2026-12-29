namespace BoardGameTracker.Common.Models;

public record GameDetails
{
    public string? Description { get; init; }
    public int? YearPublished { get; init; }
    public int? MinPlayers { get; init; }
    public int? MaxPlayers { get; init; }
    public int? MinPlayTime { get; init; }
    public int? MaxPlayTime { get; init; }
    public int? MinAge { get; init; }
    public double? Rating { get; init; }
    public double? Weight { get; init; }
}
