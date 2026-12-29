using System.ComponentModel.DataAnnotations;
using BoardGameTracker.Common.Enums;

namespace BoardGameTracker.Common.DTOs.Commands;

public class LookupGameCommand
{
    [Required]
    [StringLength(300)]
    public required string Title { get; set; }

    [StringLength(500)]
    public string? BaseGame { get; set; }

    [StringLength(10)]
    public string? Language { get; set; }

    [MaxLength(3)]
    public GameLookupPart[]? Parts { get; set; }
}
