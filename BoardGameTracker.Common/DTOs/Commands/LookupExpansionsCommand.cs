using System.ComponentModel.DataAnnotations;

namespace BoardGameTracker.Common.DTOs.Commands;

public class LookupExpansionsCommand
{
    [Required]
    [StringLength(500)]
    public required string Game { get; set; }

    [StringLength(10)]
    public string? Language { get; set; }
}
