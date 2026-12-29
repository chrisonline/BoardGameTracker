using System.ComponentModel.DataAnnotations;

namespace BoardGameTracker.Common.DTOs.Commands;

public class DescribeExpansionsCommand
{
    [Required]
    [MaxLength(500)]
    public required int[] BggIds { get; set; }

    [StringLength(10)]
    public string? Language { get; set; }
}
