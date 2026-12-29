using BoardGameTracker.Common.Enums;

namespace BoardGameTracker.Common.DTOs;

public class ExpansionDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int? BggId { get; set; }
    public int? GameId { get; set; }
    public string? Image { get; set; }
    public string? Description { get; set; }
    public int? YearPublished { get; set; }
    public int? MinPlayers { get; set; }
    public int? MaxPlayers { get; set; }
    public int? MinPlayTime { get; set; }
    public int? MaxPlayTime { get; set; }
    public int? MinAge { get; set; }
    public double? Rating { get; set; }
    public double? Weight { get; set; }
    public List<string> Designers { get; set; } = [];
    public List<string> Publishers { get; set; } = [];
    public GameState State { get; set; }
    public decimal? BuyingPrice { get; set; }
    public decimal? SoldPrice { get; set; }
    public DateTime? AdditionDate { get; set; }
    public int? StoredAtLocationId { get; set; }
    public int? StorageLocationId { get; set; }
    public int StoragePosition { get; set; }
    public BoxOrientation BoxOrientation { get; set; }
}
