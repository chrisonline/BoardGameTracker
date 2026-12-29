using System.ComponentModel.DataAnnotations;
using BoardGameTracker.Common.Enums;

namespace BoardGameTracker.Common.DTOs.Commands;

public class CreateGameCommand : GameDetailsCommand
{
    [Required]
    [StringLength(500)]
    public required string Title { get; set; }

    public string? Image { get; set; }

    [StringLength(2048)]
    public string? ShopUrl { get; set; }

    [StringLength(100)]
    public string? ChangeDetectionWatchId { get; set; }

    [StringLength(10)]
    public string? Language { get; set; }

    [Range(1, int.MaxValue)]
    public int? BggId { get; set; }

    public bool ImportBggDetails { get; set; }

    public GameState State { get; set; }
    public bool HasScoring { get; set; }
    public bool HasCoopMode { get; set; }
    public bool CoopByDefault { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? BuyingPrice { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? SoldPrice { get; set; }

    public DateTime? AdditionDate { get; set; }
}

public class UpdateGameCommand : CreateGameCommand
{
    [Range(1, int.MaxValue)]
    public int Id { get; set; }
}
