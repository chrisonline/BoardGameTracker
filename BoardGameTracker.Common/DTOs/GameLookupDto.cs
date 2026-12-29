namespace BoardGameTracker.Common.DTOs;

public class GameLookupDto
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int? YearPublished { get; set; }
    public int? MinPlayers { get; set; }
    public int? MaxPlayers { get; set; }
    public int? MinPlayTime { get; set; }
    public int? MaxPlayTime { get; set; }
    public int? MinAge { get; set; }
    public int? BggId { get; set; }
    public double? Rating { get; set; }
    public double? Weight { get; set; }
    public List<string> Designers { get; set; } = [];
    public List<string> Publishers { get; set; } = [];
    public List<string> Images { get; set; } = [];
}
