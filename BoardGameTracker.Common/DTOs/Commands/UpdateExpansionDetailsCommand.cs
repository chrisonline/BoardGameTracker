using System.ComponentModel.DataAnnotations;

namespace BoardGameTracker.Common.DTOs.Commands;

public class UpdateExpansionDetailsCommand : CreateExpansionCommand
{
    [Range(1, int.MaxValue)]
    public int? BggId { get; set; }
}
