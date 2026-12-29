using System.ComponentModel.DataAnnotations;

namespace BoardGameTracker.Common.DTOs.Commands;

public class UpdateGameExpansionsCommand
{
    public int[] ExpansionBggIds { get; set; } = [];

    public List<ExpansionChoice> Choices { get; set; } = [];
}

public class ExpansionChoice
{
    [Range(1, int.MaxValue)]
    public int BggId { get; set; }

    [StringLength(200)]
    public string? Title { get; set; }

    public int? ExpansionId { get; set; }
}
